"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import OrganizationPicker from "@/components/announcements/organizationPicker";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomSideDialog } from "@/components/ui/custom-side-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useBillingAction } from "@/hooks/useBillingAction";
import { useOrganizations } from "@/hooks/useOrganizations";
import { getApiErrorMessage, getFieldErrors } from "@/lib/apiError";
import { isAmount } from "@/lib/billing";
import { formatMoney } from "@/lib/superAdmin";

const CURRENCIES = ["usd", "gbp", "eur", "cad"];

const schema = z.object({
  agency_id: z.string().min(1, "Choose an organization"),
  amount: z.string().trim().refine(isAmount, "Enter an amount, such as 150.00"),
  currency: z.string(),
  description: z.string().trim().min(1, "Description is required"),
  days_until_due: z
    .string()
    .trim()
    .regex(/^[1-9]\d{0,2}$/, "Enter a number of days from 1 to 999"),
});

type FormValues = z.infer<typeof schema>;

export default function CreateInvoice({ onClose }: { onClose: () => void }) {
  const [sending, setSending] = useState<FormValues | null>(null);
  const { data: organizations } = useOrganizations();
  const { mutateAsync, isPending } = useBillingAction(["billing"]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      agency_id: "",
      amount: "",
      currency: CURRENCIES[0],
      description: "",
      days_until_due: "30",
    },
  });

  const save = async (values: FormValues, send: boolean) => {
    try {
      await mutateAsync({
        url: "super-admin/billing/invoices/create/",
        payload: { ...values, days_until_due: Number(values.days_until_due), send },
      });
      toast.success(send ? "Invoice created and sent" : "Draft invoice created");
      onClose();
    } catch (error) {
      const fields = getFieldErrors(error);
      for (const name of Object.keys(schema.shape) as (keyof FormValues)[]) {
        if (fields[name]) form.setError(name, { message: fields[name] });
      }
      toast.error(getApiErrorMessage(error, "Could not create the invoice. Please try again."));
      setSending(null);
    }
  };

  const recipient = organizations?.find(({ id }) => id === sending?.agency_id)?.agency_name;

  return (
    <CustomSideDialog
      title="Create Invoice"
      open
      onOpenChange={() => !isPending && onClose()}
      className="w-full md:w-[500px]"
    >
      <Form {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit((values) => save(values, false))}
          className="space-y-5"
        >
          <FormField
            control={form.control}
            name="agency_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel asChild>
                  <span>Organization</span>
                </FormLabel>
                <OrganizationPicker
                  value={field.value ? [field.value] : []}
                  onChange={(ids) => field.onChange(ids.at(-1) ?? "")}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-[1fr_auto] items-start gap-4">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
                  <FormControl>
                    <Input inputMode="decimal" placeholder="150.00" className="h-9" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-28 h-9 py-0">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CURRENCIES.map((code) => (
                        <SelectItem key={code} value={code}>
                          {code.toUpperCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea placeholder="What is this invoice for?" className="min-h-24" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="days_until_due"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Days until due</FormLabel>
                <FormControl>
                  <Input inputMode="numeric" className="h-9" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="submit"
              variant="outline"
              disabled={isPending}
              isLoading={isPending && !sending}
              loadingText="Saving..."
            >
              Save draft
            </Button>
            <Button type="button" disabled={isPending} onClick={form.handleSubmit(setSending)}>
              Create and send
            </Button>
          </div>
        </form>
      </Form>

      {sending && (
        <ConfirmDialog
          open
          destructive={false}
          title="Create and send invoice"
          description={`${recipient ?? "The organization"} will be emailed an invoice for ${formatMoney(
            sending.amount,
            sending.currency
          )} ${sending.currency.toUpperCase()}, due in ${sending.days_until_due} days.`}
          confirmLabel="Create and send"
          loadingText="Sending..."
          isPending={isPending}
          onClose={() => setSending(null)}
          onConfirm={() => save(sending, true)}
        />
      )}
    </CustomSideDialog>
  );
}
