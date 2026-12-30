"use client";
import React, { useState, useEffect } from "react";
import { CustomSideDialog } from "@/components/ui/custom-side-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import useCustomQuery from "@/hooks/useCustomQuery";
import { useCan } from "@/hooks/useCan";
import useMutate from "@/hooks/useMutate";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/apiError";
import type { Priviledge, Role, RolePayload } from "@/interfaces/super-admin";
import { useQueryClient } from "@tanstack/react-query";

interface EditRoleProps {
  edit: boolean;
  setEdit: (open: boolean) => void;
  roleId: string;
}

export default function EditRole({ edit, setEdit, roleId }: EditRoleProps) {
  // Members cannot give out privileges they do not have
  const can = useCan();
  const [roleName, setRoleName] = useState("");
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const { data } = useCustomQuery<Priviledge[]>(
    {
      url: "super-admin/priviledges/",
    },
    { queryKey: ["priviledges"] }
  );
  const { data: role, isLoading: loadingRole, isError } = useCustomQuery<Role>(
    {
      url: `super-admin/roles/${roleId}/`,
    },
    {
      queryKey: ["roles", "details", roleId],
      // A background refetch would overwrite what the user is typing
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }
  );

  useEffect(() => {
    if (!role) return;
    setSelected(
      Object.fromEntries((role.priviledges ?? []).map((p) => [p.id, true]))
    );
    setRoleName(role.name ?? "");
    setDescription(role.description ?? "");
  }, [role]);

  // A role can hold privileges missing from the assignable list. Keep them
  // visible so saving never changes them silently.
  const options = [
    ...(Array.isArray(data) ? data : []),
    ...(role?.priviledges ?? []).filter(
      (p) => !(Array.isArray(data) ? data : []).some((d) => d.id === p.id)
    ),
  ];

  const { mutateAsync, isPending: isSaving } = useMutate<unknown, RolePayload>({
    type: "patch",
    url: `super-admin/roles/${roleId}/edit/`,
  });

  const togglePerm = (permId: string) => {
    setSelected((prev) => ({
      ...prev,
      [permId]: !prev?.[permId],
    }));
  };

  

  const queryClient = useQueryClient();

  const handleSave = async () => {
    if (!roleName.trim()) {
      toast.error("Please enter a role name");
      return;
    }
    try {
      await mutateAsync({
        name: roleName.trim(),
        description,
        priviledge_ids: Object.keys(selected).filter((key) => selected[key]),
      });
      toast.success("Role updated.");
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      setEdit(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update role"));
    }
  };

  return (
    <CustomSideDialog
      title={"Edit Role"}
      open={edit}
      onOpenChange={() => setEdit(false)} 
      className="w-[500px]"
    >
      {isError && (
        <p className="text-sm text-red-500">Could not load this role.</p>
      )}
      <div className="space-y-6">
        {/* Role Info */}
        <div className="bg-[#F4F4F4] rounded-xl p-6 space-y-6">
          <div className="space-y-2">
            <Label className="text-[#1A1A1A]">Role Name</Label>
            <Input
              placeholder="Enter role name"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              className="h-10 bg-white border-[#E5E7EB] rounded-lg"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[#1A1A1A]">Description</Label>
            <Textarea
              rows={4}
              placeholder="Describe this role"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-24 bg-white border-[#E5E7EB] rounded-lg"
            />
          </div>
        </div>

        {/* Permissions */}
        <div className="bg-[#F4F4F4] rounded-xl p-6 space-y-6">
          <div className="text-base font-medium text-[#1A1A1A]">
            Set Permissions
          </div>

          <div className="space-y-3">
            {options.map((perm) => (
              <div
                key={perm.id}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex items-center justify-between bg-white p-4 rounded-lg w-full border border-[#E5E7EB]">
                  <span className="text-sm text-[#1A1A1A]">{perm.name}</span>
                </div>

                <Checkbox
                  aria-label={perm.name}
                  checked={!!selected[perm.id]}
                  disabled={!can(perm.name)}
                  onCheckedChange={() => togglePerm(perm.id)}
                  className="w-5 h-5 border-[#E5E7EB] bg-white"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Buttons */}
      <div className="flex items-center justify-end gap-4 pt-6">
        <Button
          variant="outline"
          className="border-primary text-primary hover:bg-transparent"
          onClick={() => setEdit(false)} 
        >
          Cancel
        </Button>

        <Button className="bg-primary text-white" onClick={handleSave} isLoading={isSaving || loadingRole} loadingText={isSaving ? "Saving..." : "Loading..."} disabled={!role}>
          Save
        </Button>
      </div>
    </CustomSideDialog>
  );
}
