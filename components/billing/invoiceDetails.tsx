"use client";

import { useState } from "react";
import InvoiceActionDialog from "@/components/billing/invoiceActionDialog";
import { Button } from "@/components/ui/button";
import { CustomSideDialog } from "@/components/ui/custom-side-dialog";
import EmptyComponent from "@/components/ui/EmptyComponent";
import { LoadingText } from "@/components/ui/loading-text";
import useCustomQuery from "@/hooks/useCustomQuery";
import type { Invoice } from "@/interfaces/super-admin";
import {
  billingStatusClass,
  getInvoiceActions,
  getInvoiceFile,
  INVOICE_ACTION_LABELS,
  type InvoiceAction,
} from "@/lib/billing";
import { formatDate, formatMoney, humanize } from "@/lib/superAdmin";

const DATE = "d MMM yyyy, HH:mm";

interface InvoiceDetailsProps {
  id: string;
  onClose: () => void;
}

export default function InvoiceDetails({ id, onClose }: InvoiceDetailsProps) {
  const [action, setAction] = useState<InvoiceAction | null>(null);
  const {
    data: invoice,
    isLoading,
    refetch,
    isRefetching,
  } = useCustomQuery<Invoice>(
    { url: `super-admin/billing/invoices/${id}/` },
    { queryKey: ["billing", "invoice", id], staleTime: 0 }
  );
  const file = invoice && getInvoiceFile(invoice);

  return (
    <CustomSideDialog title="Invoice" open onOpenChange={onClose} className="w-full md:w-[500px]">
      {isLoading ? (
        <div className="flex h-40 items-center justify-center text-sm text-gray-500">
          <LoadingText>Loading invoice...</LoadingText>
        </div>
      ) : !invoice ? (
        <div className="flex flex-col items-center gap-2">
          <EmptyComponent variant="primary" text="Could not load this invoice." />
          <Button
            variant="outline"
            size="sm"
            isLoading={isRefetching}
            loadingText="Retrying..."
            onClick={() => refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          <dl className="rounded-xl border border-[#E5E7EB] divide-y text-sm">
            {[
              ["Invoice ID", invoice.stripe_invoice_id || invoice.id],
              ["Organization", invoice.agency_name],
              ["Amount", `${formatMoney(invoice.amount, invoice.currency)} ${invoice.currency.toUpperCase()}`],
              [
                "Status",
                <span
                  key="status"
                  className={`rounded-full px-3 py-1 text-xs ${billingStatusClass(invoice.status)}`}
                >
                  {humanize(invoice.status)}
                </span>,
              ],
              ["Plan", humanize(invoice.billed_plan_name) || "—"],
              ["Issued", formatDate(invoice.date_issued, DATE)],
              ["Due", formatDate(invoice.due_date, DATE)],
              ["Paid", formatDate(invoice.paid_at, DATE)],
              ["Payment attempts", invoice.attempt_count ?? 0],
            ].map(([label, value], i) => (
              <div key={i} className="flex items-center justify-between gap-6 py-3 px-4">
                <dt className="shrink-0 text-[#666666]">{label}</dt>
                <dd className="font-medium text-right break-all">{value}</dd>
              </div>
            ))}
          </dl>

          {invoice.payment_failed_at && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
              Payment failed on {formatDate(invoice.payment_failed_at, DATE)}.{" "}
              {invoice.last_payment_error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            {file && (
              <Button asChild variant="outline" size="sm">
                <a href={file} target="_blank" rel="noopener noreferrer">
                  Download
                </a>
              </Button>
            )}
            {getInvoiceActions(invoice).map((name) => (
              <Button
                key={name}
                size="sm"
                variant={name === "finalize" ? "default" : "outline"}
                className={
                  name === "void" || name === "refund"
                    ? "border-red-600 text-red-600 hover:bg-red-50 hover:text-red-700"
                    : ""
                }
                onClick={() => setAction(name)}
              >
                {INVOICE_ACTION_LABELS[name]}
              </Button>
            ))}
          </div>

          {action && (
            <InvoiceActionDialog
              action={action}
              invoice={invoice}
              onClose={() => setAction(null)}
            />
          )}
        </>
      )}
    </CustomSideDialog>
  );
}
