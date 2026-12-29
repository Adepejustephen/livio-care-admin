"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { LoadingText } from "@/components/ui/loading-text";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ChangePassword from "@/components/settings/changePassword";
import useCustomQuery from "@/hooks/useCustomQuery";
import useMutate from "@/hooks/useMutate";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate } from "@/lib/superAdmin";
import { unwrap } from "@/lib/unwrap";

interface Session {
  id: number;
  device_name: string | null;
  location: string | null;
  ip_address: string | null;
  last_active: string | null;
}

interface UserSettings {
  two_factor_auth: boolean;
  current_sessions: Session[];
}

export default function SecurityPage() {
  const queryClient = useQueryClient();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data, isLoading, isError, refetch, isRefetching } = useCustomQuery<UserSettings>(
    { url: "auth/settings/user/" },
    { queryKey: ["user-settings"], staleTime: 0 }
  );
  const settings = unwrap(data);
  const enabled = settings?.two_factor_auth ?? false;
  const sessions = settings?.current_sessions ?? [];

  // The endpoint flips the current value, so it takes no payload
  const { mutateAsync: toggle2fa, isPending: toggling } = useMutate<
    { data?: { two_factor_auth?: boolean } },
    undefined
  >({ type: "post", url: "auth/settings/toggle-2fa/" });

  const handleToggle = async () => {
    try {
      const res = await toggle2fa();
      // Report what the server says happened, not what we expected
      const now = res.data?.data?.two_factor_auth ?? !enabled;
      toast.success(`Two-step verification turned ${now ? "on" : "off"}`);
      setConfirmOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update two-step verification"));
    } finally {
      queryClient.invalidateQueries({ queryKey: ["user-settings"] });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 p-4 border-b">
        <div>
          <h3 className="font-medium">Change password</h3>
          <p className="text-sm text-gray-500">Update your password for better security.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setPasswordOpen(true)}>
          Change password
        </Button>
      </div>

      {isLoading ? (
        <div className="py-12 flex justify-center text-sm text-gray-500">
          <LoadingText>Loading security settings...</LoadingText>
        </div>
      ) : isError || !settings ? (
        <div className="py-12 flex flex-col items-center gap-3 text-sm text-gray-500">
          Could not load your security settings.
          <Button
            variant="outline"
            size="sm"
            isLoading={isRefetching}
            loadingText="Retrying..."
            onClick={() => refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-4 p-4 border-b">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium">Two-step verification</h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    enabled ? "bg-[#E8F8ED] text-[#21A249]" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {enabled ? "On" : "Off"}
                </span>
              </div>
              <p className="text-sm text-gray-500">
                Require a code sent to your email as well as your password.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setConfirmOpen(true)}>
              {enabled ? "Turn off" : "Turn on"}
            </Button>
          </div>

          <div className="p-4 space-y-4">
            <div>
              <h3 className="font-medium">Active sessions</h3>
              <p className="text-sm text-gray-500">Devices currently signed in to your account.</p>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Device</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>IP address</TableHead>
                  <TableHead>Last active</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                      No active sessions found.
                    </TableCell>
                  </TableRow>
                ) : (
                  sessions.map((session) => (
                    <TableRow key={session.id}>
                      <TableCell>{session.device_name || "Unknown device"}</TableCell>
                      <TableCell>{session.location || "—"}</TableCell>
                      <TableCell>{session.ip_address || "—"}</TableCell>
                      <TableCell>{formatDate(session.last_active, "dd/MM/yyyy HH:mm")}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {passwordOpen && <ChangePassword onClose={() => setPasswordOpen(false)} />}
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleToggle}
        title={enabled ? "Turn off two-step verification?" : "Turn on two-step verification?"}
        description={
          enabled
            ? "Your account will be protected by your password only."
            : "You will need a code from your email each time you sign in. Make sure you can access that inbox."
        }
        confirmLabel={enabled ? "Turn off" : "Turn on"}
        loadingText={enabled ? "Turning off..." : "Turning on..."}
        destructive={enabled}
        isPending={toggling}
      />
    </div>
  );
}
