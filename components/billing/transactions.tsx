"use client";

import { useState } from "react";
import BillingTable from "@/components/billing/billingTable";
import InvoiceDetails from "@/components/billing/invoiceDetails";
import { BillingStats } from "@/components/dashboard/billing-summary";
import { Button } from "@/components/ui/button";
import { PeriodPicker } from "@/components/ui/period-picker";
import { TableCell, TableRow } from "@/components/ui/table";
import useCustomQuery from "@/hooks/useCustomQuery";
import { usePeriod } from "@/hooks/usePeriod";
import type { Paginated, Transaction } from "@/interfaces/super-admin";
import { billingStatusClass } from "@/lib/billing";
import { formatDate, formatMoney, humanize } from "@/lib/superAdmin";

const COLUMNS = ["Date", "Organization", "Type", "Amount", "Status", "Reference", ""];

export default function Transactions() {
  const period = usePeriod("all");
  const [invoiceId, setInvoiceId] = useState<string | null>(null);

  const filters = period.range?.params;
  const filterKey = JSON.stringify(filters);
  const [paging, setPaging] = useState({ filterKey, page: 1 });
  const page = paging.filterKey === filterKey ? paging.page : 1;

  const query = useCustomQuery<Paginated<Transaction>>(
    { url: "super-admin/billing/transactions/", config: { params: { ...filters, page } } },
    { queryKey: ["billing", "transactions", filters, page], enabled: !!period.range }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-semibold">Billing summary</h2>
        <div className="flex flex-wrap items-end gap-3">
          <PeriodPicker value={period} label="Billing period" allTime />
        </div>
      </div>
      {filters && <BillingStats params={filters} />}
      <BillingTable
        title="All Transactions"
        subject="transactions"
        columns={COLUMNS}
        hint={period.range ? undefined : period.hint}
        query={query}
        page={page}
        onPageChange={(next) => setPaging({ filterKey, page: next })}
        renderRow={({ invoice, ...transaction }) => (
          <TableRow key={transaction.id}>
            <TableCell className="whitespace-nowrap text-[#666666]">
              {formatDate(transaction.occurred_at, "d MMM yyyy, HH:mm")}
            </TableCell>
            <TableCell className="font-medium">{transaction.agency_name ?? "—"}</TableCell>
            <TableCell>
              {humanize(transaction.kind)}
              {transaction.description && (
                <p className="text-xs text-[#666666]">{transaction.description}</p>
              )}
            </TableCell>
            <TableCell className="tabular-nums">
              {formatMoney(transaction.amount, transaction.currency)}
            </TableCell>
            <TableCell>
              <span
                className={`rounded-full px-3 py-1 text-xs ${billingStatusClass(transaction.status)}`}
              >
                {humanize(transaction.status)}
              </span>
            </TableCell>
            <TableCell className="max-w-[180px] truncate text-[#666666]">
              {transaction.reference || "—"}
            </TableCell>
            <TableCell className="text-right">
              {invoice && (
                <Button variant="ghost" size="sm" onClick={() => setInvoiceId(invoice)}>
                  View invoice
                </Button>
              )}
            </TableCell>
          </TableRow>
        )}
      />
      {invoiceId && <InvoiceDetails id={invoiceId} onClose={() => setInvoiceId(null)} />}
    </div>
  );
}
