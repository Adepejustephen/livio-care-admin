import type { Announcement } from "@/interfaces/super-admin";
import { humanize } from "@/lib/superAdmin";

const STYLES: Record<string, string> = {
  published: "bg-[#E8F8ED] text-[#1B7F3B]",
  scheduled: "bg-blue-100 text-blue-800",
  draft: "bg-amber-100 text-amber-800",
};

const isFuture = (date: string | null) => !!date && Date.parse(date) > Date.now();

export const isLive = ({ status, publish_at }: Announcement) =>
  status === "published" && !isFuture(publish_at);

export const getStatus = (announcement: Announcement) => {
  const { status, publish_at, expires_at } = announcement;
  let state = status;
  if (status === "published") {
    if (isFuture(publish_at)) state = "scheduled";
    else if (expires_at && !isFuture(expires_at)) state = "expired";
  }
  return { label: humanize(state), className: STYLES[state] ?? "bg-gray-100 text-gray-700" };
};

export const getAudience = ({ audience, agencies }: Pick<Announcement, "audience" | "agencies">) => {
  if (audience !== "selected") return "All organizations";
  return `${agencies.length} ${agencies.length === 1 ? "organization" : "organizations"}`;
};
