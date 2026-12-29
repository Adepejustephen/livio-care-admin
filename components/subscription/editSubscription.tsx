"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { CustomSideDialog } from "../ui/custom-side-dialog";
import useMutate from "@/hooks/useMutate";
import { z } from "zod";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import useCustomQuery from "@/hooks/useCustomQuery";
import { getApiErrorMessage } from "@/lib/apiError";
import type { Plan } from "@/interfaces/super-admin";
import { useQueryClient } from "@tanstack/react-query";

interface EditSubscriptionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: Plan | null;
}

const featureSchema = z.object({
  feature_name: z.string().min(1, "Feature name is required"),
  feature_value: z.string().min(1, "Feature value is required"),
});

const subscriptionSchema = z.object({
  name: z.string().min(1, "Plan name is required"),
  description: z.string().min(1, "Description is required"),
  price: z.coerce.number().min(0, "Price must be positive"),
  billing_interval: z.enum(["monthly", "yearly"], {
    required_error: "Billing interval is required",
  }),
  features: z.array(featureSchema).min(1, "At least one feature is required"),
});

type SubscriptionFormValues = z.infer<typeof subscriptionSchema>;

export function EditSubscription({ open, onOpenChange, plan }: EditSubscriptionProps) {
  const queryClient = useQueryClient();
  const form = useForm<SubscriptionFormValues>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      billing_interval: "monthly",
      features: [{ feature_name: "", feature_value: "" }],
    },
  });

  const { fields, append, remove} = useFieldArray({
    control: form.control,
    name: "features",
  });

  const { data: details, isLoading, isError } = useCustomQuery<Plan>(
    { url: `billing/plans/${plan?.id}/` },
    {
      queryKey: ["billing/plans/", "details", plan?.id],
      enabled: open && !!plan,
      // A background refetch would overwrite what the user is typing
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }
  );

  useEffect(() => {
    if (!details || !open) return;
    form.reset({
      name: details.name,
      description: details.description ?? "",
      price: Number(details.price),
      billing_interval: details.billing_interval === "yearly" ? "yearly" : "monthly",
      features: details.features.length
        ? details.features.map(({ feature_name, feature_value }) => ({
            feature_name,
            feature_value,
          }))
        : [{ feature_name: "", feature_value: "" }],
    });
  }, [details, open, form]);

  const { mutateAsync, isPending } = useMutate<unknown, SubscriptionFormValues>({
    type: "patch",
    url: `billing/plans/${plan?.id}/update/`,
  });

  const onSubmit = async (values: SubscriptionFormValues) => {
    try {
      await mutateAsync(values);
      toast.success("Plan updated successfully");
      queryClient.invalidateQueries({ queryKey: ["billing/plans/"] }); // Refresh list
      onOpenChange(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update plan. Please try again."));
    }
  };

  return (
    <CustomSideDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Plan"
      className="h-full w-[600px]"
    >
      {isError && (
        <p className="text-sm text-red-500">Could not load this plan.</p>
      )}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Plan Name</FormLabel>
                <FormControl>
                  <Input placeholder="Basic Plan" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea rows={4} placeholder="Enter plan description" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price</FormLabel>
                  <FormControl>
                    <Input placeholder="0.00" type="number" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="billing_interval"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Billing Interval</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select interval" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Label>Features</Label>
              <Button 
                type="button"
                variant="ghost" 
                size="sm" 
                className="text-[#590054] hover:text-[#590054]/90 hover:bg-purple-50 p-0 h-auto font-normal"
                onClick={() => append({ feature_name: "", feature_value: "" })}
              >
                <Plus className="w-4 h-4 mr-1" /> Add Feature
              </Button>
            </div>
            <div className="space-y-3">
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-2 items-start">
                  <FormField
                    control={form.control}
                    name={`features.${index}.feature_name`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input placeholder="Feature Name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`features.${index}.feature_value`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input placeholder="Value" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {fields.length > 1 && (
                    <Button 
                      type="button"
                      variant="ghost" 
                      size="icon" 
                      onClick={() => remove(index)}
                      className="shrink-0 mt-2"
                    >
                      <Trash2 className="w-4 h-4 text-gray-500 hover:text-red-500" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            {form.formState.errors.features?.root && (
              <p className="text-sm text-red-500">
                {form.formState.errors.features.root.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-6 mt-6 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="bg-[#590054] hover:bg-[#590054]/90 text-white"
              isLoading={isPending || isLoading}
              loadingText={isPending ? "Saving..." : "Loading..."}
              disabled={!details}
            >
              Save Plan
            </Button>
          </div>
        </form>
      </Form>
    </CustomSideDialog>
  );
}