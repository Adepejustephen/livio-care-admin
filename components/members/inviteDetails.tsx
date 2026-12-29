import { CustomSideDialog } from "../ui/custom-side-dialog";
import { Button } from "../ui/button";
import type { Invitation } from "@/interfaces/super-admin";
import { formatDate, humanize } from "@/lib/superAdmin";

const InviteDetails = ({ invite, onClose }: { invite: Invitation; onClose: () => void }) => {
  const rows: [string, string][] = [
    ["Name", invite.full_name],
    ["Email", invite.email],
    ["Role", invite.role_name],
    ["Status", humanize(invite.status)],
    ["Invited by", invite.invited_by_name],
    ["Sent", formatDate(invite.created_at, "dd/MM/yyyy HH:mm")],
    ["Expires", formatDate(invite.expires_at, "dd/MM/yyyy HH:mm")],
    ["Accepted", formatDate(invite.accepted_at, "dd/MM/yyyy HH:mm")],
  ];

  return (
    <CustomSideDialog title="Invitation" open onOpenChange={onClose} className="w-[500px]">
      <div className="rounded-xl border border-[#E5E7EB] divide-y">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 py-3 px-4">
            <span className="text-[#666666]">{label}</span>
            <span className="text-sm font-medium break-all text-right">{value || "—"}</span>
          </div>
        ))}
      </div>
      <Button
        variant="outline"
        className="rounded-lg border-primary text-primary"
        onClick={onClose}
      >
        Close
      </Button>
    </CustomSideDialog>
  );
};

export default InviteDetails;
