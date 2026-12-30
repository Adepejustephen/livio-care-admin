import type { Invoice } from "@/interfaces/super-admin";

const STYLES: Record<string, string> = {
  paid: "bg-[#E8F8ED] text-[#1B7F3B]",
  succeeded: "bg-[#E8F8ED] text-[#1B7F3B]",
  open: "bg-blue-100 text-blue-800",
  pending: "bg-amber-100 text-amber-800",
  unpaid: "bg-amber-100 text-amber-800",
  uncollectible: "bg-red-200 text-red-800",
  failed: "bg-red-200 text-red-800",
};

export const billingStatusClass = (status?: string | null) =>
  STYLES[status?.toLowerCase() ?? ""] ?? "bg-gray-100 text-gray-700";

export type InvoiceAction = "finalize" | "resend" | "void" | "refund";

const ACTIONS: Record<string, InvoiceAction[]> = {
  draft: ["finalize"],
  open: ["resend", "void"],
  uncollectible: ["void"],
  paid: ["refund"],
};

/** What the API allows for an invoice in this status. */
export const getInvoiceActions = ({ status }: Invoice) => ACTIONS[status?.toLowerCase()] ?? [];

export const INVOICE_ACTION_LABELS: Record<InvoiceAction, string> = {
  finalize: "Finalize",
  resend: "Resend",
  void: "Void",
  refund: "Refund",
};

const safeUrl = (url?: string | null) => (url && /^https?:\/\//i.test(url) ? url : undefined);

export const getInvoiceFile = ({ pdf_url, hosted_invoice_url }: Invoice) =>
  safeUrl(pdf_url) ?? safeUrl(hosted_invoice_url);

export const isAmount = (value: string) => /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0;
