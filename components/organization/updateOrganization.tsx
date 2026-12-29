"use client";

import { LoadingText } from "@/components/ui/loading-text";
import React, { useEffect } from 'react';
import useMutate from "@/hooks/useMutate";
import useCustomQuery from "@/hooks/useCustomQuery";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CustomSideDialog } from "@/components/ui/custom-side-dialog";
import { getApiErrorMessage, getFieldErrors } from "@/lib/apiError";
import type { AgencyDetails, UpdateAgencyPayload } from "@/interfaces/super-admin";

// The details endpoint does not return services_offered or no_of_sites, so those
// start blank and are only sent when the user fills them in.
const updateOrganizationSchema = z.object({
  name: z.string().trim().min(1, "Organization name is required"),
  services_offered: z.array(z.string()),
  no_of_sites: z.string().regex(/^\d*$/, "Must be 0 or greater"),
  is_suspended: z.boolean(),
});

type UpdateOrganizationFormValues = z.infer<typeof updateOrganizationSchema>;

interface UpdateOrganizationProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  organizationId: string | null;
}

export default function UpdateOrganization({ open, setOpen, organizationId }: UpdateOrganizationProps) {
  const queryClient = useQueryClient();

  const { data: agencyData, isLoading, isError } = useCustomQuery<AgencyDetails>({
    url: `super-admin/agencies/${organizationId}/`,
  }, {
    queryKey: ["agency-details", organizationId],
    enabled: !!organizationId && open,
    // A background refetch would overwrite what the user is typing
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const { mutateAsync, isPending } = useMutate<unknown, UpdateAgencyPayload>({
    type: "patch",
    url: `super-admin/agencies/${organizationId}/edit/`,
  });

  const form = useForm<UpdateOrganizationFormValues>({
    resolver: zodResolver(updateOrganizationSchema),
    defaultValues: {
      name: '',
      services_offered: [],
      no_of_sites: '',
      is_suspended: false,
    },
  });

  const initialSuspended =
    agencyData?.is_suspended ?? agencyData?.status?.toLowerCase() === "suspended";

  useEffect(() => {
    if (!agencyData) return;
    form.reset({
      name: agencyData.agency_name || '',
      services_offered: [],
      no_of_sites: '',
      is_suspended: initialSuspended,
    });
  }, [agencyData, initialSuspended, form]);

  const handleSubmit = async (values: UpdateOrganizationFormValues) => {
    const payload: UpdateAgencyPayload = {};
    if (values.name !== agencyData?.agency_name) payload.name = values.name;
    if (values.services_offered.length > 0) payload.services_offered = values.services_offered;
    if (values.no_of_sites !== '') payload.no_of_sites = Number(values.no_of_sites);
    if (values.is_suspended !== initialSuspended) payload.is_suspended = values.is_suspended;

    if (Object.keys(payload).length === 0) {
      toast.info("No changes to save");
      return;
    }

    try {
      await mutateAsync(payload);
      toast.success("Organization updated successfully");
      queryClient.invalidateQueries({ queryKey: ["agencies"] });
      queryClient.invalidateQueries({ queryKey: ["agencies-analytics"] });
      queryClient.invalidateQueries({ queryKey: ["agency-details", organizationId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setOpen(false);
    } catch (error) {
      const fieldErrors = Object.entries(getFieldErrors(error)).filter(
        ([key]) => key in updateOrganizationSchema.shape
      );
      if (fieldErrors.length === 0) {
        toast.error(getApiErrorMessage(error, "Failed to update organization"));
      }
      fieldErrors.forEach(([key, message]) =>
        form.setError(key as keyof UpdateOrganizationFormValues, { type: "server", message })
      );
    }
  };

  return (
    <CustomSideDialog
      title="Update Organization"
      open={open}
      onOpenChange={setOpen}
      className="w-[500px]"
    >
      {isLoading ? (
          <div className="flex items-center justify-center h-40"><LoadingText /></div>
      ) : isError ? (
          <div className="flex items-center justify-center h-40 text-sm text-red-500">Could not load this organization.</div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter organization name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="services_offered"
              render={() => (
                <FormItem>
                  <FormLabel>Services</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    Selecting any replaces the current list. Leave blank to keep it.
                  </p>
                  <div className="space-y-2">
                    {["residential", "domiciliary", "live_in"].map((service) => (
                      <FormField
                        key={service}
                        control={form.control}
                        name="services_offered"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={service}
                              className="flex flex-row items-center space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(service)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, service])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== service
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal capitalize">
                                {service.replace('_', ' ')}
                              </FormLabel>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="no_of_sites"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Number of Sites</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} placeholder="Leave blank to keep current" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="is_suspended"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Suspended</FormLabel>
                    <div className="text-[0.8rem] text-muted-foreground">
                      Suspend this organization
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="flex items-center justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className='bg-white text-primary hover:bg-gray-100 border-primary'>
                Cancel
              </Button>
              <Button type="submit" isLoading={isPending} loadingText="Saving...">
                Save
              </Button>
            </div>
          </form>
        </Form>
      )}
    </CustomSideDialog>
  );
}