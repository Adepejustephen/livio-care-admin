"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useMutate from "@/hooks/useMutate";
import type { AgencySummary } from "@/interfaces/super-admin";
import { getApiErrorMessage } from "@/lib/apiError";

interface DeleteOrganizationProps {
  organization: AgencySummary;
  onClose: () => void;
  onDeleted: () => void;
}

export default function DeleteOrganization({
  organization: { id, agency_name },
  onClose,
  onDeleted,
}: DeleteOrganizationProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const { mutateAsync, isPending } = useMutate<unknown, { confirm_name: string }>({
    type: "delete",
    url: `super-admin/agencies/${id}/delete/`,
  });

  const remove = async () => {
    try {
      await mutateAsync({ confirm_name: name });
      toast.success(`${agency_name} deleted`);
      onDeleted();
      for (const key of ["agencies", "agencies-analytics", "dashboard", "reports"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status;
      toast.error(
        status === 409
          ? "This organization has billing or protected records, so it can't be deleted. Suspend it instead."
          : getApiErrorMessage(error, "Could not delete the organization")
      );
    }
  };

  return (
    <ConfirmDialog
      open
      title="Delete organization"
      description={`${agency_name} will be permanently deleted. This can't be undone. Organizations with billing history can only be suspended.`}
      confirmLabel="Delete"
      loadingText="Deleting..."
      isPending={isPending}
      disabled={name !== agency_name}
      onClose={onClose}
      onConfirm={remove}
    >
      <div className="space-y-2">
        <Label htmlFor="confirm-name" className="block leading-normal">
          Type <strong>{agency_name}</strong> to confirm
        </Label>
        <Input
          id="confirm-name"
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
    </ConfirmDialog>
  );
}
