"use client";

import { useState } from "react";
import { Download, Eye, MoreVertical } from "lucide-react";
import BillingTable from "@/components/billing/billingTable";
import InvoiceActionDialog from "@/components/billing/invoiceActionDialog";
import InvoiceDetails from "@/components/billing/invoiceDetails";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ExportMenu } from "@/components/ui/export-menu";
import { Input } from "@/components/ui/input";
import { PeriodPicker } from "@/components/ui/period-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TableCell, TableRow } from "@/components/ui/table";
import useCustomQuery from "@/hooks/useCustomQuery";
import { useDebounce } from "@/hooks/useDebounce";
import { usePeriod } from "@/hooks/usePeriod";
import type { Invoice, Paginated } from "@/interfaces/super-admin";
import {
  billingStatusClass,
  getInvoiceActions,
  getInvoiceFile,
  INVOICE_ACTION_LABELS,
  type InvoiceAction,
} from "@/lib/billing";
import { formatDate, formatMoney, humanize } from "@/lib/superAdmin";

const COLUMNS = ["Invoice ID", "Organization", "Amount", "Status", "Date", "Due date", ""];
const STATUSES = [
  { value: "all", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "open", label: "Open" },
  { value: "paid", label: "Paid" },
  { value: "void", label: "Void" },
  { value: "uncollectible", label: "Uncollectible" },
  { value: "failed", label: "Failed payments" },
];

type Panel =
  | { type: "view"; invoice: Invoice }
  | { type: "action"; action: InvoiceAction; invoice: Invoice };

export default function Invoices() {
  const period = usePeriod("all");
  const [agency, setAgency] = useState("");
  const [status, setStatus] = useState("all");
  const [panel, setPanel] = useState<Panel | null>(null);
  const agencyName = useDebounce(agency.trim());

  const filters = {
    ...period.range?.params,
    agency_name: agencyName || undefined,
    status: ["all", "failed"].includes(status) ? undefined : status,
    failed: status === "failed" || undefined,
  };
  // The page belongs to one set of filters, so changing any of them starts again at 1
  const filterKey = JSON.stringify(filters);
  const [paging, setPaging] = useState({ filterKey, page: 1 });
  const page = paging.filterKey === filterKey ? paging.page : 1;

  const query = useCustomQuery<Paginated<Invoice>>(
    { url: "super-admin/billing/invoices/", config: { params: { ...filters, page } } },
    { queryKey: ["billing", "invoices", filters, page], enabled: !!period.range }
  );

  return (
    <>
      <BillingTable
        title="All Invoices"
        subject="invoices"
        columns={COLUMNS}
        hint={period.range ? undefined : period.hint}
        query={query}
        page={page}
        onPageChange={(next) => setPaging({ filterKey, page: next })}
        filters={
          <>
            <Input
              placeholder="Search by organization"
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              className="h-9 w-full sm:w-[220px]"
            />
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-44 h-9 py-0" aria-label="Invoice status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <PeriodPicker value={period} label="Invoice period" allTime />
            <div className="sm:ml-auto">
              <ExportMenu
                title="Export invoices"
                note="Uses the chosen period, not the other filters."
                url="super-admin/billing/invoices/export/"
                name="invoices"
                params={period.range?.params}
                className="h-9"
              />
            </div>
          </>
        }
        renderRow={(invoice) => {
          const file = getInvoiceFile(invoice);
          return (
            <TableRow key={invoice.id}>
              <TableCell className="max-w-[180px] truncate font-medium">
                {invoice.stripe_invoice_id || invoice.id}
              </TableCell>
              <TableCell>{invoice.agency_name ?? "—"}</TableCell>
              <TableCell className="tabular-nums">
                {formatMoney(invoice.amount, invoice.currency)}
              </TableCell>
              <TableCell>
                <span
                  className={`rounded-full px-3 py-1 text-xs ${billingStatusClass(invoice.status)}`}
                >
                  {humanize(invoice.status)}
                </span>
                {invoice.payment_failed_at && (
                  <p className="mt-1 text-xs text-red-600">Payment failed</p>
                )}
              </TableCell>
              <TableCell>{formatDate(invoice.date_issued ?? invoice.created_at)}</TableCell>
              <TableCell>{formatDate(invoice.due_date)}</TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Actions for invoice ${invoice.stripe_invoice_id || invoice.id}`}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem onClick={() => setPanel({ type: "view", invoice })}>
                      <Eye className="w-4 h-4 mr-2" /> View
                    </DropdownMenuItem>
                    {file && (
                      <DropdownMenuItem asChild>
                        <a href={file} target="_blank" rel="noopener noreferrer">
                          <Download className="w-4 h-4 mr-2" /> Download
                        </a>
                      </DropdownMenuItem>
                    )}
                    {getInvoiceActions(invoice).map((action) => (
                      <DropdownMenuItem
                        key={action}
                        className={action === "void" || action === "refund" ? "text-red-600" : ""}
                        onClick={() => setPanel({ type: "action", action, invoice })}
                      >
                        {INVOICE_ACTION_LABELS[action]}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          );
        }}
      />

      {panel?.type === "view" && (
        <InvoiceDetails id={panel.invoice.id} onClose={() => setPanel(null)} />
      )}
      {panel?.type === "action" && (
        <InvoiceActionDialog
          action={panel.action}
          invoice={panel.invoice}
          onClose={() => setPanel(null)}
        />
      )}
    </>
  );
}
