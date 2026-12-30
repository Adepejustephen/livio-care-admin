"use client";

import { Button } from "@/components/ui/button";
import { CustomSideDialog } from "@/components/ui/custom-side-dialog";
import useCustomQuery from "@/hooks/useCustomQuery";
import { useOrganizations } from "@/hooks/useOrganizations";
import type { Announcement } from "@/interfaces/super-admin";
import { getAudience, getStatus } from "@/lib/announcements";
import { formatDate } from "@/lib/superAdmin";

const DATE = "d MMM yyyy, HH:mm";

interface AnnouncementDetailsProps {
  announcement: Announcement;
  onClose: () => void;
  onEdit: (announcement: Announcement) => void;
}

export default function AnnouncementDetails({
  announcement: listed,
  onClose,
  onEdit,
}: AnnouncementDetailsProps) {
  const { data } = useCustomQuery<Announcement>(
    { url: `super-admin/announcements/${listed.id}/` },
    { queryKey: ["announcements", "details", listed.id], staleTime: 0 }
  );
  const announcement = data ?? listed;
  const { data: organizations, isLoading } = useOrganizations();
  const status = getStatus(announcement);
  const names = new Map(organizations?.map((org) => [org.id, org.agency_name]));

  return (
    <CustomSideDialog
      title="Announcement"
      open
      onOpenChange={onClose}
      className="w-full md:w-[500px]"
    >
      <div className="space-y-3">
        <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${status.className}`}>
          {status.label}
        </span>
        <h3 className="text-lg font-semibold break-words">{announcement.title}</h3>
        <p className="text-sm whitespace-pre-wrap break-words">{announcement.body}</p>
      </div>

      <dl className="rounded-xl border border-[#E5E7EB] divide-y text-sm">
        {[
          ["Sent to", getAudience(announcement)],
          ["Publish date", formatDate(announcement.publish_at, DATE)],
          ["Expires", announcement.expires_at ? formatDate(announcement.expires_at, DATE) : "Never"],
          ["Created", formatDate(announcement.created_at, DATE)],
          ["Last updated", formatDate(announcement.updated_at, DATE)],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3 px-4">
            <dt className="text-[#666666]">{label}</dt>
            <dd className="font-medium text-right">{value}</dd>
          </div>
        ))}
      </dl>

      {announcement.audience === "selected" && (
        <section>
          <h3 className="mb-2 font-medium">Organizations</h3>
          <ul className="flex flex-wrap gap-2 text-sm">
            {announcement.agencies.map((id) => (
              <li key={id} className="rounded-full bg-gray-100 px-3 py-1">
                {names.get(id) ?? (isLoading ? "Loading..." : "Unknown organization")}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
        <Button onClick={() => onEdit(announcement)}>Edit</Button>
      </div>
    </CustomSideDialog>
  );
}
