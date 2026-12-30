"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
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
  current_sessions: Session[];
}

export default function SecurityPage() {
  const [passwordOpen, setPasswordOpen] = useState(false);

  const { data, isLoading, isError, refetch, isRefetching } = useCustomQuery<UserSettings>(
    { url: "auth/settings/user/" },
    { queryKey: ["user-settings"], staleTime: 0 }
  );
  const settings = unwrap(data);
  const sessions = settings?.current_sessions ?? [];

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

      <div className="p-4 border-b">
        <div className="flex items-center gap-2">
          <h3 className="font-medium">Two-step verification</h3>
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#E8F8ED] text-[#21A249]">
            Always on
          </span>
        </div>
        <p className="text-sm text-gray-500">
          Required for every administrator. You enter a code from your authenticator app each time you log in.
        </p>
      </div>

      <div className="p-4 space-y-4">
        <div>
          <h3 className="font-medium">Active sessions</h3>
          <p className="text-sm text-gray-500">Devices currently signed in to your account.</p>
        </div>
        {isLoading ? (
          <div className="py-12 flex justify-center text-sm text-gray-500">
            <LoadingText>Loading sessions...</LoadingText>
          </div>
        ) : isError || !settings ? (
          <div className="py-12 flex flex-col items-center gap-3 text-sm text-gray-500">
            Could not load your sessions.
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
        )}
      </div>

      {passwordOpen && <ChangePassword onClose={() => setPasswordOpen(false)} />}
    </div>
  );
}
