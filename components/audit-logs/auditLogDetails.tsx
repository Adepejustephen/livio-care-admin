"use client";

import { Button } from "@/components/ui/button";
import { CustomSideDialog } from "@/components/ui/custom-side-dialog";
import type { AuditLog } from "@/interfaces/super-admin";
import { formatAction } from "@/lib/activity";
import { formatDate, humanize } from "@/lib/superAdmin";

export interface AuditFilter {
  label: string;
  params: Record<string, string>;
}

const formatValue = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value) && value.every((v) => typeof v !== "object")) {
    return value.join(", ") || "—";
  }
  return typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
};

const getChanges = ({ before, after }: AuditLog) =>
  [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])]
    .map((field) => ({
      field,
      from: formatValue(before?.[field]),
      to: formatValue(after?.[field]),
    }))
    .filter(({ from, to }) => from !== to);

const getFilters = (log: AuditLog): AuditFilter[] => {
  const filters: AuditFilter[] = [];
  if (log.actor) {
    filters.push({
      label: `By ${log.actor_email || "this person"}`,
      params: { actor_id: String(log.actor) },
    });
  }
  if (log.agency) {
    filters.push({
      label: `For ${log.agency_name || "this organization"}`,
      params: { agency_id: log.agency },
    });
  }
  if (log.target_type && log.target_id) {
    filters.push({
      label: `This ${formatAction(log.target_type).toLowerCase()}'s history`,
      params: { target_type: log.target_type, target_id: log.target_id },
    });
  }
  filters.push({ label: formatAction(log.action), params: { action: log.action } });
  return filters;
};

interface AuditLogDetailsProps {
  log: AuditLog;
  onClose: () => void;
  onFilter: (filter: AuditFilter) => void;
}

export default function AuditLogDetails({ log, onClose, onFilter }: AuditLogDetailsProps) {
  const changes = getChanges(log);
  const details = [
    ["Date", formatDate(log.created_at, "d MMM yyyy, HH:mm:ss")],
    ["Done by", log.actor_email || "Unknown"],
    ["Organization", log.agency_name || "—"],
    ["Affected", log.target_type ? formatAction(log.target_type) : "—"],
    ["Record ID", log.target_id || "—"],
    ["IP address", log.ip_address || "—"],
  ];

  return (
    <CustomSideDialog
      title={formatAction(log.action) || "Audit log"}
      open
      onOpenChange={onClose}
      className="w-full md:w-[500px]"
    >
      <dl className="rounded-xl border border-[#E5E7EB] divide-y text-sm">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3 px-4">
            <dt className="shrink-0 text-[#666666]">{label}</dt>
            <dd className="font-medium text-right break-all">{value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h3 className="mb-2 font-medium">Changes</h3>
        {changes.length === 0 ? (
          <p className="text-sm text-gray-500">No field changes were recorded.</p>
        ) : (
          <ul className="space-y-3">
            {changes.map(({ field, from, to }) => (
              <li key={field} className="rounded-xl border border-[#E5E7EB] p-4 text-sm">
                <p className="mb-2 font-medium">{humanize(field.replace("priviledge", "privilege"))}</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-[#666666]">Before</p>
                    <p className="whitespace-pre-wrap break-words">{from}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#666666]">After</p>
                    <p className="whitespace-pre-wrap break-words">{to}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 font-medium">Show related logs</h3>
        <div className="flex flex-wrap gap-2">
          {getFilters(log).map((filter) => (
            <Button
              key={filter.label}
              variant="outline"
              size="sm"
              className="h-auto max-w-full whitespace-normal break-all py-1.5 text-left"
              onClick={() => onFilter(filter)}
            >
              {filter.label}
            </Button>
          ))}
        </div>
      </section>
    </CustomSideDialog>
  );
}
