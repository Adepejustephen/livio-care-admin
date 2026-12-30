"use client";

import { LoadingText } from "@/components/ui/loading-text";
import React, { useState } from "react";
import { CustomSideDialog } from "@/components/ui/custom-side-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import useCustomQuery from "@/hooks/useCustomQuery";
import { useCan } from "@/hooks/useCan";
import useMutate from "@/hooks/useMutate";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/lib/apiError";
import type { Paginated, Role } from "@/interfaces/super-admin";

interface SendInviteProps {
  add: boolean;
  setAdd: (open: boolean) => void;
}

export default function SendInvite({ add, setAdd }: SendInviteProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("");

  const queryClient = useQueryClient();
  const can = useCan();
  const { data: rolesRes, isPending: loadingRoles } = useCustomQuery<Paginated<Role>>(
    { url: "super-admin/roles/", config: { params: { page_size: 100 } } },
    { queryKey: ["roles", "options"] }
  );
  const roles = rolesRes?.results ?? [];

  const { mutateAsync: sendInvite, isPending: sending } = useMutate<unknown, {
    first_name: string;
    last_name: string;
    email: string;
    role: string;
  }>({ type: "post", url: "super-admin/members/add/" });

  const handleSend = async () => {
    const parts = name.trim().split(/\s+/);
    const first_name = parts[0] ?? "";
    const last_name = parts.slice(1).join(" ");

    if (!first_name || !last_name || !email.trim() || !role) {
      toast.error("Please enter a first and last name, email and role");
      return;
    }
    try {
      await sendInvite({ first_name, last_name, email: email.trim(), role });
      toast.success("Invite sent successfully");
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
      setAdd(false);
      setName("");
      setEmail("");
      setRole("");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to send invite"));
    }
  };

  return (
    <CustomSideDialog
      title="Send invite"
      open={add}
      onOpenChange={() => setAdd(false)}
      className="w-[500px]"
    >
      <div className="bg-[#F4F4F4] rounded-xl p-6 space-y-6">
        <div className="space-y-2">
          <Label className="text-[#1A1A1A]">Name</Label>
          <Input
            placeholder="Enter full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-10 bg-white border-[#E5E7EB] rounded-lg"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-[#1A1A1A]">Email</Label>
          <Input
            type="email"
            placeholder="Enter email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 bg-white border-[#E5E7EB] rounded-lg"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-[#1A1A1A]">Role</Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger className="h-10 bg-white border-[#E5E7EB] rounded-lg">
              <SelectValue placeholder={loadingRoles ? <LoadingText size={14}>Loading roles...</LoadingText> : "Select role"} />
            </SelectTrigger>
            <SelectContent>
              {roles.map((r) => (
                <SelectItem
                  key={r.id}
                  value={r.id}
                  disabled={!can(...(r.priviledges ?? []).map((p) => p.name))}
                >
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-end gap-4 pt-6">
        <Button
          variant="outline"
          className="border-primary text-primary hover:bg-transparent"
          onClick={() => setAdd(false)}
        >
          Cancel
        </Button>
        <Button className="bg-primary text-white" onClick={handleSend} isLoading={sending} loadingText="Sending...">
          Send
        </Button>
      </div>
    </CustomSideDialog>
  );
}