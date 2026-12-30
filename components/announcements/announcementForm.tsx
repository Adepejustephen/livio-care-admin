"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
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
import useMutate from "@/hooks/useMutate";
import type { Announcement, AnnouncementPayload } from "@/interfaces/super-admin";
import { getAudience, isLive } from "@/lib/announcements";
import { getApiErrorMessage, getFieldErrors } from "@/lib/apiError";

const schema = z
  .object({
    title: z.string().trim().min(1, "Title is required"),
    body: z.string().trim().min(1, "Message is required"),
    audience: z.enum(["selected", "all"]),
    agencies: z.array(z.string()),
    publish_at: z.string(),
    expires_at: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.audience === "selected" && values.agencies.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["agencies"],
        message: "Choose at least one organization",
      });
    }
    if (
      values.expires_at &&
      values.publish_at &&
      Date.parse(values.expires_at) <= Date.parse(values.publish_at)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expires_at"],
        message: "Expiry must be after the publish date",
      });
    }
  });

type FormValues = z.infer<typeof schema>;

const toInput = (iso?: string | null) => (iso ? format(new Date(iso), "yyyy-MM-dd'T'HH:mm") : "");
const toIso = (value: string) => new Date(value).toISOString();

interface AnnouncementFormProps {
  announcement?: Announcement;
  onClose: () => void;
}

export default function AnnouncementForm({ announcement, onClose }: AnnouncementFormProps) {
  const queryClient = useQueryClient();
  const [publishing, setPublishing] = useState<FormValues | null>(null);
  const [savingAs, setSavingAs] = useState<string | null>(null);
  const live = !!announcement && isLive(announcement);
  const published = announcement?.status === "published";

  const { mutateAsync } = useMutate<Announcement, AnnouncementPayload>({
    type: announcement ? "patch" : "post",
    url: announcement
      ? `super-admin/announcements/${announcement.id}/`
      : "super-admin/announcements/",
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: announcement?.title ?? "",
      body: announcement?.body ?? "",
      audience: !announcement || announcement.audience === "selected" ? "selected" : "all",
      agencies: announcement?.agencies ?? [],
      publish_at: toInput(announcement?.publish_at),
      expires_at: toInput(announcement?.expires_at),
    },
  });
  const audience = form.watch("audience");

  const save = async (values: FormValues, status: string) => {
    const payload: AnnouncementPayload = {
      title: values.title,
      body: values.body,
      status,
      audience: values.audience,
      agencies: values.audience === "selected" ? values.agencies : [],
    };
    if (values.publish_at) {
      if (!live) payload.publish_at = toIso(values.publish_at);
    } else if (announcement) {
      payload.publish_at = status === "published" ? new Date().toISOString() : null;
    }
    if (values.expires_at) payload.expires_at = toIso(values.expires_at);
    else if (announcement) payload.expires_at = null;

    setSavingAs(status);
    try {
      await mutateAsync(payload);
      toast.success(
        status === "published" && !published ? "Announcement published" : "Announcement saved"
      );
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      onClose();
    } catch (error) {
      const fields = getFieldErrors(error);
      for (const name of Object.keys(form.getValues()) as (keyof FormValues)[]) {
        if (fields[name]) form.setError(name, { message: fields[name] });
      }
      toast.error(getApiErrorMessage(error, "Could not save the announcement"));
      setPublishing(null);
    } finally {
      setSavingAs(null);
    }
  };

  const isExpiryValid = (values: FormValues) => {
    if (!values.expires_at || Date.parse(values.expires_at) > Date.now()) return true;
    form.setError("expires_at", { message: "Expiry must be in the future" });
    return false;
  };

  const onSave = (values: FormValues) => {
    const changed = values.expires_at !== toInput(announcement?.expires_at);
    if (!changed || isExpiryValid(values)) save(values, currentStatus);
  };

  const onPublish = (values: FormValues) => {
    if (isExpiryValid(values)) setPublishing(values);
  };

  const currentStatus = announcement?.status ?? "draft";

  return (
    <CustomSideDialog
      title={announcement ? "Edit Announcement" : "New Announcement"}
      open
      onOpenChange={() => !savingAs && onClose()}
      className="w-full md:w-[500px]"
    >
      <Form {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSave)}
          className="space-y-5"
        >
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="Scheduled maintenance" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="body"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Message</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="What do organizations need to know?"
                    className="min-h-32"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="audience"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Send to</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="h-9 py-0">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="selected">Selected organizations</SelectItem>
                    <SelectItem value="all">All organizations</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {audience === "selected" && (
            <FormField
              control={form.control}
              name="agencies"
              render={({ field }) => (
                <FormItem>
                  <FormLabel asChild>
                    <span>Organizations</span>
                  </FormLabel>
                  <OrganizationPicker value={field.value} onChange={field.onChange} />
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2 items-start">
            {!live && (
              <FormField
                control={form.control}
                name="publish_at"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Publish on (optional)</FormLabel>
                    <FormControl>
                      <Input type="datetime-local" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="expires_at"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Expires on (optional)</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="submit"
              variant={published ? "default" : "outline"}
              disabled={!!savingAs}
              isLoading={!!savingAs && !publishing}
              loadingText="Saving..."
            >
              {announcement && currentStatus !== "draft" ? "Save changes" : "Save draft"}
            </Button>
            {!published && (
              <Button type="button" disabled={!!savingAs} onClick={form.handleSubmit(onPublish)}>
                Publish
              </Button>
            )}
          </div>
        </form>
      </Form>

      {publishing && (
        <ConfirmDialog
          open
          destructive={false}
          title="Publish announcement"
          description={`"${publishing.title}" will be visible to ${getAudience(publishing).toLowerCase()}${
            publishing.publish_at && Date.parse(publishing.publish_at) > Date.now()
              ? ` from ${format(new Date(publishing.publish_at), "d MMM yyyy, HH:mm")}`
              : " straight away"
          }.`}
          confirmLabel="Publish"
          loadingText="Publishing..."
          isPending={!!savingAs}
          onClose={() => setPublishing(null)}
          onConfirm={() => save(publishing, "published")}
        />
      )}
    </CustomSideDialog>
  );
}
