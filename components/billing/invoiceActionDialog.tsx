"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBillingAction } from "@/hooks/useBillingAction";
import type { Invoice, Refund } from "@/interfaces/super-admin";
import { getApiErrorMessage } from "@/lib/apiError";
import { INVOICE_ACTION_LABELS, isAmount, type InvoiceAction } from "@/lib/billing";
import { formatMoney } from "@/lib/superAdmin";

const REASONS = [
  { value: "requested_by_customer", label: "Requested by customer" },
  { value: "duplicate", label: "Duplicate" },
  { value: "fraudulent", label: "Fraudulent" },
];

const TEXT: Record<InvoiceAction, { describe: string; loading: string; done: string }> = {
  finalize: {
    describe: "The invoice becomes ready to pay and can't go back to a draft.",
    loading: "Finalizing...",
    done: "Invoice finalized",
  },
  resend: {
    describe: "The invoice is emailed to the organization again.",
    loading: "Sending...",
    done: "Invoice sent",
  },
  void: {
    describe: "The invoice is cancelled and can no longer be paid. This can't be undone.",
    loading: "Voiding...",
    done: "Invoice voided",
  },
  refund: {
    describe: "The money goes back to the organization's payment method. This can't be undone.",
    loading: "Refunding...",
    done: "Refund submitted",
  },
};

interface InvoiceActionDialogProps {
  action: InvoiceAction;
  invoice: Invoice;
  onClose: () => void;
}

export default function InvoiceActionDialog({
  action,
  invoice,
  onClose,
}: InvoiceActionDialogProps) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState(REASONS[0].value);
  const { mutateAsync, isPending } = useBillingAction<{ refund?: Refund }>(["billing"]);

  const { describe, loading, done } = TEXT[action];
  const label = INVOICE_ACTION_LABELS[action];
  const total = formatMoney(invoice.amount, invoice.currency);
  const refunding = action === "refund";
  const value = amount.trim();
  const valid = !value || (isAmount(value) && Number(value) <= Number(invoice.amount));

  const run = async () => {
    try {
      const { refund } = await mutateAsync({
        url: `super-admin/billing/invoices/${invoice.id}/${action}/`,
        payload: refunding ? { ...(value && { amount: value }), reason } : {},
      });
      if (refund?.status === "failed") toast.error("The refund failed. No money was returned.");
      else toast.success(refund?.status === "succeeded" ? "Refund completed" : done);
      onClose();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, `Could not ${label.toLowerCase()} the invoice. Please try again.`)
      );
    }
  };

  return (
    <ConfirmDialog
      open
      title={`${label} invoice`}
      description={`${invoice.agency_name}, ${total}. ${describe}`}
      confirmLabel={refunding && value && valid ? `Refund ${formatMoney(value, invoice.currency)}` : label}
      loadingText={loading}
      destructive={refunding || action === "void"}
      disabled={refunding && !valid}
      isPending={isPending}
      onClose={onClose}
      onConfirm={run}
    >
      {refunding && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="refund-amount">Amount ({invoice.currency.toUpperCase()})</Label>
            <Input
              id="refund-amount"
              inputMode="decimal"
              placeholder="Leave blank to refund everything left"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={!valid}
            />
            {!valid && (
              <p className="text-sm text-red-600">Enter an amount up to {total}.</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="refund-reason">Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger id="refund-reason" className="h-9 py-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </ConfirmDialog>
  );
}
