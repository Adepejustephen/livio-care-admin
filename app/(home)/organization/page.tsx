"use client";

import { LoadingText } from "@/components/ui/loading-text";
import { useState } from "react";
import Image from "next/image";
import { IoIosNotificationsOutline } from "react-icons/io";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Filter, Search, X, MoreVertical, Eye, Pencil, PauseCircle, PlayCircle, CreditCard, Trash2, Users } from "lucide-react";
import { CustomDialog } from "@/components/ui/custom-dialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useCan } from "@/hooks/useCan";
import useCustomQuery from "@/hooks/useCustomQuery";
import useMutate from "@/hooks/useMutate";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate, getTotalPages, humanize } from "@/lib/superAdmin";
import type {
  AgencyAnalytics,
  AgencyDetails,
  AgencySummary,
  Paginated,
  UpdateAgencyPayload,
} from "@/interfaces/super-admin";
import AddOrganization from "@/components/organization/addOrganization";
import UpdateOrganization from "@/components/organization/updateOrganization";
import DeleteOrganization from "@/components/organization/deleteOrganization";
import ExportOrganizations from "@/components/organization/exportOrganizations";
import OrganizationSubscription from "@/components/organization/organizationSubscription";
import OrganizationUsers from "@/components/organization/organizationUsers";

const EMPTY_FILTERS = { plan_name: "", status: "", start_date: "", end_date: "" };

const isSuspended = (org: AgencySummary) =>
  org.is_suspended ?? org.status?.toLowerCase() === "suspended";

const statusClass = (status?: string) =>
  status?.toLowerCase() === "active"
    ? "bg-[#E8F8ED] text-[#21A249]"
    : "bg-red-200 text-red-800";

// KPI card used at the top
function KpiCard({
  label,
  value,
  bg,
  loading,
}: {
  label: string;
  value: React.ReactNode;
  bg: string;
  loading?: boolean;
}) {
  return (
    <Card className="px-4 py-6 w-full rounded-[10px] shadow border-gray-100" style={{ backgroundColor: bg }}>
      <div className="flex items-center gap-2 text-sm font-medium mb-2">
        <span className="rounded-full p-1" style={{ backgroundColor: "#FFDFDF" }}>
          <IoIosNotificationsOutline color="#F63636" />
        </span>
        {label}
      </div>
      {loading ? (
        <div className="h-8 bg-gray-200 rounded animate-pulse" />
      ) : (
        <p className="text-2xl font-semibold">{value}</p>
      )}
    </Card>
  );
}

export default function OrganizationPage() {
  const queryClient = useQueryClient();
  const can = useCan();
  const canManage = can("manage_agencies");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [search, setSearch] = useState("");

  const { data: agenciesAnalytics, isPending: loadingAnalytics } =
    useCustomQuery<AgencyAnalytics>(
      { url: "super-admin/agencies/analytics/" },
      { queryKey: ["agencies-analytics"] }
    );

  const {
    data: agenciesData,
    isPending: loadingAgencies,
    isError: agenciesError,
  } = useCustomQuery<Paginated<AgencySummary>>(
    {
      url: "super-admin/agencies/",
      config: {
        params: {
          plan_name: filters.plan_name || undefined,
          status: filters.status || undefined,
          start_date: filters.start_date || undefined,
          end_date: filters.end_date || undefined,
          page,
        },
      },
    },
    { queryKey: ["agencies", filters, page] }
  );

  // The agencies endpoint has no text search, so this narrows the loaded page.
  const term = search.trim().toLowerCase();
  const agencies = (agenciesData?.results ?? []).filter(
    (org) =>
      !term ||
      org.agency_name?.toLowerCase().includes(term) ||
      org.primary_email?.toLowerCase().includes(term)
  );
  const totalPages = getTotalPages(agenciesData, page);

  // View & edit state
  const [viewOpen, setViewOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedAgencyId, setSelectedAgencyId] = useState<string | null>(null);
  const [panel, setPanel] = useState<{
    type: "users" | "subscription" | "delete";
    org: AgencySummary;
  } | null>(null);
  const [suspension, setSuspension] = useState<{ org: AgencySummary; suspend: boolean } | null>(null);

  const { data: selectedOrg, isError: agencyDetailsError } = useCustomQuery<AgencyDetails>(
    { url: `super-admin/agencies/${selectedAgencyId}/` },
    { queryKey: ["agency-details", selectedAgencyId], enabled: !!selectedAgencyId && viewOpen }
  );

  const { mutateAsync: editAgency, isPending: updatingSuspension } = useMutate<
    unknown,
    UpdateAgencyPayload
  >({ type: "patch", url: "super-admin/agencies/:id/edit/" });

  const openView = (id: string) => {
    setSelectedAgencyId(id);
    setViewOpen(true);
  };

  const openEdit = (id: string) => {
    setSelectedAgencyId(id);
    setEditOpen(true);
  };

  const updateFilter = (change: Partial<typeof EMPTY_FILTERS>) => {
    setFilters((prev) => ({ ...prev, ...change }));
    setPage(1);
  };

  const confirmSuspension = async () => {
    if (!suspension) return;
    const { org, suspend } = suspension;
    try {
      await editAgency({ is_suspended: suspend }, { id: org.id });
      toast.success(`${org.agency_name} ${suspend ? "suspended" : "unsuspended"}`);
      queryClient.invalidateQueries({ queryKey: ["agencies"] });
      queryClient.invalidateQueries({ queryKey: ["agencies-analytics"] });
      queryClient.invalidateQueries({ queryKey: ["agency-details", org.id] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setSuspension(null);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, `Failed to ${suspend ? "suspend" : "unsuspend"} organization`)
      );
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 md:px-12">
      {/* KPIs + Export */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 w-full md:flex-1 md:max-w-[528px]">
          <KpiCard label="Total Organizations" value={agenciesAnalytics?.total_agencies ?? 0} bg="#FCF6FF"  loading={loadingAnalytics}/>
          <KpiCard label="Active Organizations" value={agenciesAnalytics?.total_active_agencies ?? 0} bg="#FCF6FF" loading={loadingAnalytics}/>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-2 w-full md:w-auto">
          <ExportOrganizations search={search} start={filters.start_date} end={filters.end_date} />
          {canManage && (
            <Button className="bg-primary text-white rounded-sm w-full md:w-auto" onClick={() => setAddOpen(true)}>
              + Add Organization
            </Button>
          )}
        </div>
      </div>

      {/* Table Card */}
      <Card className="rounded-xl">
        <div className="border-b border-[#E5E7EB] pb-3">
        <div className="px-4 md:px-6 flex flex-col md:flex-row items-start md:items-center justify-between mb-3 gap-4 pt-4">
          <div className="text-lg font-medium ">All Organizations</div>

          {/* Toolbar */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 w-full md:w-auto">
            <div className="flex-1 hidden md:block" />
            <div className="relative w-full md:w-[320px]">
              <Input placeholder="Search this page" value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 bg-[#F9FAFB] border-[#E5E7EB] pl-9 rounded-3xl w-full" />
              <Search className="absolute top-1/2 left-3 -translate-y-1/2 w-4 h-4 text-[#666666]" />
            </div>
          </div>
            <Button variant="outline" className="rounded-lg w-full md:w-auto" onClick={() => setFilterOpen(true)}>
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
        </div>
        </div>

        {/* Table */}
        <div className="px-4 md:px-6 overflow-x-auto">
          <Table className="">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Primary Email</TableHead>
                <TableHead>Total Clients</TableHead>
                <TableHead>Total Caregivers</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
               {loadingAgencies ? (
              <>
            {[...Array(5)].map((_, index) => (
              <TableRow key={index}>
                {[...Array(7)].map((__, colIndex) => (
                  <TableCell key={colIndex}>
                    <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </>
            ) :(
              agencies.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <div className="h-[360px] flex flex-col items-center justify-center">
                      <Image
                        width={120}
                        height={120}
                        alt="Empty"
                        src="/EmptyNotification.svg"
                        className="opacity-90"
                      />
                      <p className="mt-4 font-medium">
                        {agenciesError ? "Could not load organizations." : "No organizations found."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                agencies.map((org) => (
                  <TableRow key={org.id}>
                    <TableCell className="text-[#1A1A1A]">{org?.agency_name ?? "-"}</TableCell>
                    <TableCell className="text-[#666666]">{org?.primary_email ?? "-"}</TableCell>
                    <TableCell className="text-left">{org?.total_clients ?? "-"}</TableCell>
                    <TableCell className="text-left">{org?.total_caregivers ?? "-"}</TableCell>
                    <TableCell>{org?.plan_name ?? "-"}</TableCell>
                    <TableCell>
                      <span className={`px-3 py-1 rounded-full ${statusClass(org.status)} text-xs`}>
                        {org.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Actions for ${org.agency_name}`}>
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => openView(org.id)}>
                            <Eye className="w-4 h-4 mr-2" /> View
                          </DropdownMenuItem>
                          {canManage && (
                            <DropdownMenuItem onClick={() => openEdit(org.id)}>
                              <Pencil className="w-4 h-4 mr-2" /> Update
                            </DropdownMenuItem>
                          )}
                          {can("manage_organization_users") && (
                            <DropdownMenuItem onClick={() => setPanel({ type: "users", org })}>
                              <Users className="w-4 h-4 mr-2" /> Users
                            </DropdownMenuItem>
                          )}
                          {can("manage_plans") && (
                            <DropdownMenuItem onClick={() => setPanel({ type: "subscription", org })}>
                              <CreditCard className="w-4 h-4 mr-2" /> Subscription
                            </DropdownMenuItem>
                          )}
                          {/* Status can read "inactive" for reasons other than
                              suspension, so inactive agencies get both actions. */}
                          {canManage && !isSuspended(org) && (
                            <DropdownMenuItem onClick={() => setSuspension({ org, suspend: true })}>
                              <PauseCircle className="w-4 h-4 mr-2" /> Suspend
                            </DropdownMenuItem>
                          )}
                          {canManage && (org.is_suspended ?? org.status?.toLowerCase() !== "active") && (
                            <DropdownMenuItem onClick={() => setSuspension({ org, suspend: false })}>
                              <PlayCircle className="w-4 h-4 mr-2" /> Unsuspend
                            </DropdownMenuItem>
                          )}
                          {canManage && (
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => setPanel({ type: "delete", org })}
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )

            )}
            </TableBody>
          </Table>
        </div>

        {/* Right-side View Panel */}
        {viewOpen && (
            <>
            <div
                className="fixed inset-0 bg-black/20 z-40"
                onClick={() => setViewOpen(false)}
            />
                <div className="fixed right-0 md:right-6 top-[68px] w-full md:w-[400px] bg-white shadow-2xl border border-[#E5E7EB] z-50 overflow-hidden h-[calc(100vh-80px)] md:h-auto md:max-h-[calc(100vh-100px)] rounded-l-xl md:rounded-xl">
                     <div className="flex items-center justify-between p-4 border-b border-[#E5E7EB]">
              <h2 className="text-lg font-semibold text-[#1A1A1A]">
                Organization Details
              </h2>
              <button
                onClick={() => setViewOpen(false)}
                className="p-1 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-[#666666]" />
              </button>
            </div>
                    <div className="space-y-6 max-h-[500px] overflow-y-auto p-6">
                    {!selectedOrg ? (
                      <div className="h-[300px] flex items-center justify-center text-sm text-gray-500">
                        {agencyDetailsError ? "Could not load this organization." : <LoadingText>Loading details...</LoadingText>}
                      </div>
                    ) : (
                    <>
                    {/* Details Card */}
                    <div className="">
                        <div className="flex justify-between items-center py-4 px-4 border-b">
                        <span className="text-[#666666]">Name</span>
                        <span className="font-medium">{selectedOrg.agency_name}</span>
                        </div>
                        <div className="flex justify-between items-center py-4 px-4 border-b">
                        <span className="text-[#666666]">Primary Email</span>
                        <span className="font-medium">{selectedOrg.primary_email}</span>
                        </div>
                        <div className="flex justify-between items-center py-4 px-4 border-b">
                        <span className="text-[#666666]">Total Clients</span>
                        <span className="font-medium">{selectedOrg.total_clients}</span>
                        </div>
                        <div className="flex justify-between items-center py-4 px-4 border-b">
                        <span className="text-[#666666]">Total Caregivers</span>
                        <span className="font-medium">{selectedOrg.total_caregivers}</span>
                        </div>
                        <div className="flex justify-between items-center py-4 px-4 border-b">
                        <span className="text-[#666666]">Status</span>
                        <span className={`px-3 py-1 rounded-full ${statusClass(selectedOrg.status)} text-xs`}>
                            {selectedOrg.status}
                        </span>
                        </div>
                        <div className="flex justify-between items-center py-4 px-4 border-b">
                        <span className="text-[#666666]">Plan</span>
                        <span className="font-medium">{selectedOrg.plan_name}</span>
                        </div>
                        <div className="flex justify-between items-center py-4 px-4">
                        <span className="text-[#666666]">Services Type</span>
                        <span className="font-medium">
                            {[selectedOrg.agency_type ?? []].flat().map(humanize).join(", ") || "—"}
                        </span>
                        </div>
                    </div>

                    {/* Recent Activity */}
                    <div className="rounded-2xl border border-[#F5D6FF] bg-[#FFF3FF]">
                        <div className="px-4 py-3 border-b">
                        <span className="font-medium">Recent Activity</span>
                        </div>
                        <div className="flex justify-between items-center py-4 px-4 border-b">
                        <span className="text-[#666666]">Last login</span>
                        <span className="font-medium">
                            {formatDate(selectedOrg.last_login, "dd/MM/yyyy HH:mm")}
                        </span>
                        </div>
                        <div className="flex justify-between items-center py-4 px-4 border-b">
                        <span className="text-[#666666]">Account Created</span>
                        <span className="font-medium">
                            {formatDate(selectedOrg.date_joined)}
                        </span>
                        </div>
                        <div className="flex justify-between items-center py-4 px-4">
                        <span className="text-[#666666]">Last payment</span>
                        <span className="font-medium">
                            {formatDate(selectedOrg.last_subscription_payment_date)}
                        </span>
                        </div>
                    </div>
                    </>
                    )}
                    </div>
                </div>
        </>
        )}

        {addOpen && <AddOrganization addOpen={addOpen} setAddOpen={setAddOpen} />}
        
        {editOpen && (
          <UpdateOrganization open={editOpen} setOpen={setEditOpen} organizationId={selectedAgencyId} />
        )}

        {panel?.type === "users" && (
          <OrganizationUsers organization={panel.org} onClose={() => setPanel(null)} />
        )}
        {panel?.type === "subscription" && (
          <OrganizationSubscription organization={panel.org} onClose={() => setPanel(null)} />
        )}
        {panel?.type === "delete" && (
          <DeleteOrganization
            organization={panel.org}
            onClose={() => setPanel(null)}
            onDeleted={() => {
              setPanel(null);
              if (agenciesData?.results.length === 1 && page > 1) setPage(page - 1);
            }}
          />
        )}

        {suspension && (
          <ConfirmDialog
            open
            onClose={() => setSuspension(null)}
            onConfirm={confirmSuspension}
            title={suspension.suspend ? "Suspend Organization" : "Unsuspend Organization"}
            description={
              suspension.suspend
                ? `Suspend ${suspension.org.agency_name}? You can unsuspend it later.`
                : `Restore access for ${suspension.org.agency_name}?`
            }
            confirmLabel={suspension.suspend ? "Suspend" : "Unsuspend"}
            loadingText={suspension.suspend ? "Suspending..." : "Unsuspending..."}
            destructive={suspension.suspend}
            isPending={updatingSuspension}
          />
        )}

        {/* Pagination */}
      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />

      {filterOpen && (
        <CustomDialog open={filterOpen} onOpenChange={setFilterOpen} title="Filter Agencies">
          <div className="px-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-[#666666]">Plan</label>
                <Select value={filters.plan_name} onValueChange={(v) => updateFilter({ plan_name: v })}>
                  <SelectTrigger className="h-9 bg-[#F9FAFB] border-[#E5E7EB]">
                    <SelectValue placeholder="Select plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm text-[#666666]">Status</label>
                <Select value={filters.status} onValueChange={(v) => updateFilter({ status: v })}>
                  <SelectTrigger className="h-9 bg-[#F9FAFB] border-[#E5E7EB]">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm text-[#666666]">Start date</label>
                <Input type="date" value={filters.start_date} onChange={(e) => updateFilter({ start_date: e.target.value })} className="h-9 bg-[#F9FAFB] border-[#E5E7EB]" />
              </div>
              <div>
                <label className="text-sm text-[#666666]">End date</label>
                <Input type="date" value={filters.end_date} onChange={(e) => updateFilter({ end_date: e.target.value })} className="h-9 bg-[#F9FAFB] border-[#E5E7EB]" />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 p-6">
            <Button variant="outline" className="border-primary text-primary" onClick={() => { updateFilter(EMPTY_FILTERS); setFilterOpen(false); }}>Clear</Button>
            <Button className="bg-primary text-white" onClick={() => setFilterOpen(false)}>Apply</Button>
          </div>
        </CustomDialog>
      )}
      </Card>
    </div>
  )
}