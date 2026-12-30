"use client";

import { useState } from "react";
import { subMonths, format } from "date-fns";
import { Banknote, CircleAlert, FileClock, Undo2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/dashboard/stat-card";
import useCustomQuery from "@/hooks/useCustomQuery";
import type { BillingSummary as Summary } from "@/interfaces/super-admin";
import { formatMoney } from "@/lib/superAdmin";

const lastTwelveMonths = () => {
  const start = new Date();
  start.setDate(1);
  return Array.from({ length: 12 }, (_, i) => {
    const date = subMonths(start, i);
    return { value: format(date, "yyyy-MM"), label: format(date, "MMMM yyyy") };
  });
};

/** One line per currency, because amounts in different currencies cannot be added. */
export function Money({ rows }: { rows: { currency: string; amount: string }[] }) {
  if (rows.length === 0) return <>{formatMoney(0)}</>;
  return rows.map(({ currency, amount }) => (
    <p key={currency}>
      {formatMoney(amount, currency)}
      {rows.length > 1 && (
        <span className="ml-1 inline-block text-xs font-normal text-gray-500">{currency.toUpperCase()}</span>
      )}
    </p>
  ));
}

/** The billing figures for the given calendar filters. */
export function BillingStats({ params }: { params: Record<string, string> }) {
  const { data, isLoading, isError } = useCustomQuery<Summary>(
    { url: "super-admin/billing/summary/", config: { params } },
    { queryKey: ["billing", "summary", params] }
  );

  const revenue = data?.revenue ?? [];
  const outstanding = data?.outstanding ?? [];
  const unpaid = outstanding.reduce((sum, row) => sum + row.count, 0);
  const stat = (value: React.ReactNode) => (isError ? "—" : value);
  const note = (text: string) => !isError && <p className="text-xs text-gray-500">{text}</p>;

  return (
    <>
      {isError && (
        <p role="alert" className="text-sm text-gray-500">
          Billing figures are not available. They could not be loaded, or your role does not
          include them.
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Net Revenue"
          icon={Banknote}
          bg="#FCF6FF"
          loading={isLoading}
          value={stat(
            <Money rows={revenue.map((r) => ({ currency: r.currency, amount: r.net }))} />
          )}
        >
          {note("After refunds")}
        </StatCard>
        <StatCard
          label="Refunds"
          icon={Undo2}
          bg="#F6F9FF"
          loading={isLoading}
          value={stat(
            <Money rows={revenue.map((r) => ({ currency: r.currency, amount: r.refunds }))} />
          )}
        />
        <StatCard
          label="Outstanding"
          icon={FileClock}
          bg="#FFFAF0"
          loading={isLoading}
          value={stat(<Money rows={outstanding} />)}
        >
          {note(`${unpaid} unpaid ${unpaid === 1 ? "invoice" : "invoices"}`)}
        </StatCard>
        <StatCard
          label="Failed Payments"
          icon={CircleAlert}
          bg="#FFF6F6"
          loading={isLoading}
          value={stat(data?.failed_payments ?? 0)}
        />
      </div>
    </>
  );
}

export default function BillingSummary() {
  const [months] = useState(lastTwelveMonths);
  const [month, setMonth] = useState(months[0].value);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold">Billing</h2>
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="w-44 h-9 py-0 bg-white" aria-label="Billing month">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {months.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <BillingStats params={{ month }} />
    </section>
  );
}
