"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomSideDialog } from "@/components/ui/custom-side-dialog";
import EmptyComponent from "@/components/ui/EmptyComponent";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingText } from "@/components/ui/loading-text";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import useCustomQuery from "@/hooks/useCustomQuery";
import { useBillingAction } from "@/hooks/useBillingAction";
import type {
  AgencySubscription,
  AgencySummary,
  Plan,
  SubscriptionAction,
} from "@/interfaces/super-admin";
import { getApiErrorMessage } from "@/lib/apiError";
import { fetchAll } from "@/lib/fetchAll";
import { formatDate, formatMoney, humanize } from "@/lib/superAdmin";

const ENDED = ["canceled", "cancelled", "expired", "incomplete_expired", "inactive"];
const MAX_TRIAL_DAYS = 730;
const DATE = "d MMM yyyy";

type Dialog = "change_plan" | "trial" | "cancel" | "resume";

const statusClass = (status: string) =>
  status === "active"
    ? "bg-[#E8F8ED] text-[#1B7F3B]"
    : status.startsWith("trial")
      ? "bg-blue-100 text-blue-800"
      : ENDED.includes(status)
        ? "bg-gray-100 text-gray-700"
        : "bg-amber-100 text-amber-800";

function Status({ value }: { value: string }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs ${statusClass(value.toLowerCase())}`}>
      {humanize(value)}
    </span>
  );
}

interface OrganizationSubscriptionProps {
  organization: AgencySummary;
  onClose: () => void;
}

export default function OrganizationSubscription({
  organization: { id, agency_name },
  onClose,
}: OrganizationSubscriptionProps) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [planId, setPlanId] = useState("");
  const [days, setDays] = useState("14");
  const [immediate, setImmediate] = useState(false);

  const { data, isLoading, isError, error, refetch, isRefetching } = useCustomQuery<{
    results: AgencySubscription[];
  }>(
    { url: `super-admin/agencies/${id}/subscription/` },
    { queryKey: ["agency-subscription", id], staleTime: 0 }
  );
  const plansQuery = useQuery({
    queryKey: ["billing/plans/", "all"],
    queryFn: () => fetchAll<Plan>("billing/plans/"),
    enabled: dialog === "change_plan" || dialog === "trial",
    staleTime: 180_000,
  });
  const { mutateAsync, isPending } = useBillingAction([
    "agencies",
    "agencies-analytics",
    "agency-details",
    "agency-subscription",
    "billing",
  ]);

  const subscriptions = [...(data?.results ?? [])].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)
  );
  const current = subscriptions.find(({ status }) => !ENDED.includes(status.toLowerCase()));
  const past = subscriptions.filter((subscription) => subscription !== current);
  const trialing = !!current?.status.toLowerCase().startsWith("trial");
  const denied = (error as AxiosError | null)?.response?.status === 403;

  const plans = (plansQuery.data ?? []).filter(
    (plan) => plan.is_active && !(dialog === "change_plan" && plan.id === current?.plan)
  );
  const trialDays = Number(days);
  const validDays = Number.isInteger(trialDays) && trialDays >= 1 && trialDays <= MAX_TRIAL_DAYS;

  const open = (next: Dialog) => {
    setPlanId(next === "trial" ? (current?.plan ?? "") : "");
    setDays("14");
    setImmediate(next === "cancel" && !!current?.cancel_at_period_end);
    setDialog(next);
  };

  const run = async (action: SubscriptionAction, done: string) => {
    try {
      await mutateAsync({ url: `super-admin/agencies/${id}/subscription/`, payload: action });
      toast.success(done);
      setDialog(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not update the subscription. Please try again."));
    }
  };

  const planPicker = (
    <div className="space-y-2">
      <Label htmlFor="plan">Plan</Label>
      <Select value={planId} onValueChange={setPlanId} disabled={!plansQuery.isSuccess}>
        <SelectTrigger id="plan" className="h-9 py-0">
          <SelectValue placeholder={plansQuery.isLoading ? "Loading plans..." : "Select a plan"} />
        </SelectTrigger>
        <SelectContent>
          {plans.map((plan) => (
            <SelectItem key={plan.id} value={plan.id}>
              {humanize(plan.name)} ({formatMoney(plan.price)} {humanize(plan.billing_interval)})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {plansQuery.isError && <p className="text-sm text-red-600">Could not load plans.</p>}
      {plansQuery.isSuccess && plans.length === 0 && (
        <p className="text-sm text-gray-500">There are no other active plans.</p>
      )}
    </div>
  );

  const shared = {
    open: true,
    isPending,
    onClose: () => setDialog(null),
  };

  return (
    <CustomSideDialog
      title={`${agency_name} subscription`}
      open
      onOpenChange={() => !isPending && onClose()}
      className="w-full md:w-[500px]"
    >
      {isLoading ? (
        <div className="flex h-40 items-center justify-center text-sm text-gray-500">
          <LoadingText>Loading subscription...</LoadingText>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-2">
          <EmptyComponent
            variant="primary"
            text={
              denied
                ? "Your role does not include access to subscriptions."
                : "Could not load the subscription."
            }
          />
          {!denied && (
            <Button
              variant="outline"
              size="sm"
              isLoading={isRefetching}
              loadingText="Retrying..."
              onClick={() => refetch()}
            >
              Try again
            </Button>
          )}
        </div>
      ) : (
        <>
          {current ? (
            <dl className="rounded-xl border border-[#E5E7EB] divide-y text-sm">
              {[
                ["Plan", humanize(current.plan_name) || "—"],
                ["Status", <Status key="status" value={current.status} />],
                ["Started", formatDate(current.start_date, DATE)],
                [
                  current.cancel_at_period_end ? "Ends" : "Next billing",
                  formatDate(
                    current.cancel_at_period_end
                      ? (current.end_date ?? current.next_billing_date)
                      : current.next_billing_date,
                    DATE
                  ),
                ],
                ["Last payment", formatDate(current.last_payment_date, DATE)],
              ].map(([label, value], i) => (
                <div key={i} className="flex items-center justify-between gap-6 py-3 px-4">
                  <dt className="text-[#666666]">{label}</dt>
                  <dd className="font-medium text-right">{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-[#666666]">No current subscription.</p>
          )}

          {current?.cancel_at_period_end && (
            <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-800">
              This subscription is set to cancel at the end of the billing period.
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            {current && (
              <Button size="sm" onClick={() => open("change_plan")}>
                Change plan
              </Button>
            )}
            <Button
              size="sm"
              variant={current ? "outline" : "default"}
              onClick={() => open("trial")}
            >
              {trialing ? "Extend trial" : "Assign trial"}
            </Button>
            {current?.cancel_at_period_end && (
              <Button size="sm" variant="outline" onClick={() => open("resume")}>
                Resume
              </Button>
            )}
            {current && (
              <Button
                size="sm"
                variant="outline"
                className="border-red-600 text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={() => open("cancel")}
              >
                Cancel subscription
              </Button>
            )}
          </div>

          {past.length > 0 && (
            <section>
              <h3 className="mb-2 font-medium">History</h3>
              <ul className="rounded-xl border border-[#E5E7EB] divide-y text-sm">
                {past.map((subscription) => (
                  <li
                    key={subscription.id}
                    className="flex items-center justify-between gap-4 py-3 px-4"
                  >
                    <div>
                      <p className="font-medium">{humanize(subscription.plan_name) || "—"}</p>
                      <p className="text-xs text-[#666666]">
                        {formatDate(subscription.start_date, DATE)} to{" "}
                        {formatDate(subscription.end_date, DATE)}
                      </p>
                    </div>
                    <Status value={subscription.status} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {dialog === "change_plan" && (
        <ConfirmDialog
          {...shared}
          destructive={false}
          title="Change plan"
          description={`${agency_name} moves to the new plan now. The price difference for the current period is prorated.`}
          confirmLabel="Change plan"
          loadingText="Changing..."
          disabled={!planId}
          onConfirm={() => run({ action: "change_plan", plan_id: planId }, "Plan changed")}
        >
          {planPicker}
        </ConfirmDialog>
      )}

      {dialog === "trial" && (
        <ConfirmDialog
          {...shared}
          destructive={false}
          title={trialing ? "Extend trial" : "Assign trial"}
          description={`Choose the plan and trial length for ${agency_name}.`}
          confirmLabel={trialing ? "Extend trial" : "Assign trial"}
          loadingText="Saving..."
          disabled={!planId || !validDays}
          onConfirm={() =>
            run({ action: "trial", plan_id: planId, trial_days: trialDays }, "Trial saved")
          }
        >
          {planPicker}
          <div className="space-y-2">
            <Label htmlFor="trial-days">Trial days (up to {MAX_TRIAL_DAYS})</Label>
            <Input
              id="trial-days"
              type="number"
              min={1}
              max={MAX_TRIAL_DAYS}
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </div>
        </ConfirmDialog>
      )}

      {dialog === "cancel" && (
        <ConfirmDialog
          {...shared}
          title="Cancel subscription"
          description={
            immediate
              ? `${agency_name} loses its subscription straight away. Paid invoices are not refunded automatically.`
              : `${agency_name} keeps its subscription until the end of the billing period. You can resume it before then.`
          }
          confirmLabel="Cancel subscription"
          loadingText="Cancelling..."
          dismissLabel="Keep subscription"
          onConfirm={() =>
            run(
              { action: "cancel", immediate },
              immediate ? "Subscription cancelled" : "Subscription set to cancel"
            )
          }
        >
          <div className="space-y-2">
            <Label htmlFor="cancel-when">When</Label>
            <Select
              value={immediate ? "now" : "period-end"}
              onValueChange={(value) => setImmediate(value === "now")}
            >
              <SelectTrigger id="cancel-when" className="h-9 py-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {!current?.cancel_at_period_end && (
                  <SelectItem value="period-end">At the end of the billing period</SelectItem>
                )}
                <SelectItem value="now">Immediately</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </ConfirmDialog>
      )}

      {dialog === "resume" && (
        <ConfirmDialog
          {...shared}
          destructive={false}
          title="Resume subscription"
          description={`${agency_name}'s scheduled cancellation is removed and billing continues as normal.`}
          confirmLabel="Resume"
          loadingText="Resuming..."
          onConfirm={() => run({ action: "resume" }, "Subscription resumed")}
        />
      )}
    </CustomSideDialog>
  );
}
