"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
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
import { Switch } from "@/components/ui/switch";
import useCustomQuery from "@/hooks/useCustomQuery";
import useMutate from "@/hooks/useMutate";
import type { Member, Paginated, Role } from "@/interfaces/super-admin";
import { getApiErrorMessage, getFieldErrors } from "@/lib/apiError";
import { useUser } from "@/store";
import { useCan } from "@/hooks/useCan";

const schema = z.object({
  first_name: z.string().trim().min(1, "First name is required"),
  last_name: z.string().trim().min(1, "Last name is required"),
  role: z.string().min(1, "Choose a role"),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

interface EditMemberProps {
  member: Member;
  onClose: () => void;
}

export default function EditMember({ member, onClose }: EditMemberProps) {
  const [confirming, setConfirming] = useState<Partial<FormValues> | null>(null);
  const queryClient = useQueryClient();
  const isSelf = useUser()?.id === member.id;
  const can = useCan();

  const { data } = useCustomQuery<Paginated<Role>>(
    { url: "super-admin/roles/", config: { params: { page_size: 100 } } },
    { queryKey: ["roles", "options"] }
  );
  const roles: Pick<Role, "id" | "name" | "priviledges">[] = data?.results ?? [];
  const options = roles.some(({ id }) => id === member.role)
    ? roles
    : [{ id: member.role, name: member.role_name, priviledges: member.role_permissions ?? [] }, ...roles];

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: member.first_name,
      last_name: member.last_name,
      role: member.role,
      is_active: member.is_active,
    },
  });

  const { mutateAsync, isPending } = useMutate<unknown, Partial<FormValues>>({
    type: "patch",
    url: `super-admin/members/${member.id}/edit/`,
  });

  const save = async (changes: Partial<FormValues>) => {
    try {
      await mutateAsync(changes);
      toast.success("Member updated");
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      onClose();
    } catch (error) {
      const fields = getFieldErrors(error);
      for (const name of Object.keys(schema.shape) as (keyof FormValues)[]) {
        if (fields[name]) form.setError(name, { message: fields[name] });
      }
      toast.error(getApiErrorMessage(error, "Could not update the member. Please try again."));
      setConfirming(null);
    }
  };

  const submit = (values: FormValues) => {
    // Only what changed, because a role or status change signs the member out
    const changes: Partial<FormValues> = Object.fromEntries(
      Object.entries(values).filter(([name, value]) => value !== member[name as keyof FormValues])
    );
    if (Object.keys(changes).length === 0) return onClose();
    if ("role" in changes || "is_active" in changes) return setConfirming(changes);
    return save(changes);
  };

  const who = isSelf ? "You" : member.full_name;
  const effects = confirming && [
    confirming.role &&
      `${who} will have the ${options.find(({ id }) => id === confirming.role)?.name} role.`,
    confirming.is_active === false && `${who} will no longer be able to log in.`,
    confirming.is_active && `${who} will be able to log in again.`,
    `${who} will be signed out of every device.`,
  ];

  return (
    <CustomSideDialog
      title="Edit Member"
      open
      onOpenChange={() => !isPending && onClose()}
      className="w-full md:w-[500px]"
    >
      <Form {...form}>
        <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
          <p className="text-sm text-[#666666] break-all">{member.email}</p>
          {(["first_name", "last_name"] as const).map((name) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{name === "first_name" ? "First name" : "Last name"}</FormLabel>
                  <FormControl>
                    <Input className="h-10" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Role</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {options.map(({ id, name, priviledges }) => (
                      <SelectItem
                        key={id}
                        value={id}
                        disabled={id !== member.role && !can(...(priviledges ?? []).map((p) => p.name))}
                      >
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="is_active"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between gap-4 rounded-lg border border-[#E5E7EB] p-4">
                  <FormLabel>Active</FormLabel>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isPending} loadingText="Saving...">
              Save
            </Button>
          </div>
        </form>
      </Form>

      {confirming && effects && (
        <ConfirmDialog
          open
          title={isSelf ? "Change your own access" : "Change member access"}
          description={effects.filter(Boolean).join(" ")}
          confirmLabel="Save changes"
          loadingText="Saving..."
          destructive={isSelf || confirming.is_active === false}
          isPending={isPending}
          onClose={() => setConfirming(null)}
          onConfirm={() => save(confirming)}
        />
      )}
    </CustomSideDialog>
  );
}
