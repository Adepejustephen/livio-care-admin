"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/data-table";
import useMutate from "@/hooks/useMutate";
import useCustomQuery from "@/hooks/useCustomQuery";
import { useDebounce } from "@/hooks/useDebounce";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Plus, MoreVertical, Eye, Pencil, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import AddRole from "@/components/members/addRole";
import SendInvite from "@/components/members/sendInvite";
import { MemberDetails } from "@/components/members/memberDetails";
import EditMember from "@/components/members/editMember";
import RoleList from "@/components/members/roleList";
import RoleDetails from "@/components/members/roleDetails";
import EditRole from "@/components/members/editRole";
import InvitesList from "@/components/members/invitesList";
import InviteDetails from "@/components/members/inviteDetails";
import type { Invitation, Member, Paginated, Role } from "@/interfaces/super-admin";
import { getApiErrorMessage } from "@/lib/apiError";
import { getTotalPages } from "@/lib/superAdmin";

type Tab = "members" | "roles" | "invites";

type PendingAction =
  | { type: "member"; item: Member }
  | { type: "role"; item: Role }
  | { type: "invite"; item: Invitation };

const TABS: { id: Tab; label: string; title: string }[] = [
  { id: "members", label: "Members", title: "All Members" },
  { id: "roles", label: "Roles", title: "All Roles" },
  { id: "invites", label: "Invites", title: "All Invites" },
];

const ALL = "all";
const orUndefined = (value: string) => (value === ALL ? undefined : value);

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-10 w-[150px] border-[#E5E7EB]" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{label}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function MembersPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("members");

  const [memberPage, setMemberPage] = useState(1);
  const [rolePage, setRolePage] = useState(1);
  const [invitePage, setInvitePage] = useState(1);

  const [memberSearch, setMemberSearch] = useState("");
  const [memberRole, setMemberRole] = useState(ALL);
  const [memberStatus, setMemberStatus] = useState(ALL);
  const [roleSearch, setRoleSearch] = useState("");
  const [inviteRole, setInviteRole] = useState(ALL);
  const [inviteStatus, setInviteStatus] = useState(ALL);
  const roleName = useDebounce(roleSearch.trim());

  const [addRoleOpen, setAddRoleOpen] = useState(false);
  const [sendInviteOpen, setSendInviteOpen] = useState(false);
  const [viewedMemberId, setViewedMemberId] = useState<string | null>(null);
  const [editedMember, setEditedMember] = useState<Member | null>(null);
  const [viewedRole, setViewedRole] = useState<Role | null>(null);
  const [editedRoleId, setEditedRoleId] = useState<string | null>(null);
  const [viewedInvite, setViewedInvite] = useState<Invitation | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const {
    data: memberData,
    isLoading: loadingMembers,
    isError: membersError,
  } = useCustomQuery<Paginated<Member>>(
    {
      url: "super-admin/members/",
      config: {
        params: {
          role_name: orUndefined(memberRole),
          status: orUndefined(memberStatus),
          page: memberPage,
        },
      },
    },
    {
      queryKey: ["members", memberRole, memberStatus, memberPage],
      enabled: activeTab === "members",
    }
  );
  const {
    data: roleData,
    isLoading: loadingRoles,
    isError: rolesError,
  } = useCustomQuery<Paginated<Role>>(
    {
      url: "super-admin/roles/",
      config: { params: { role_name: roleName || undefined, page: rolePage } },
    },
    { queryKey: ["roles", "list", roleName, rolePage], enabled: activeTab === "roles" }
  );
  const {
    data: inviteData,
    isLoading: loadingInvites,
    isError: invitesError,
  } = useCustomQuery<Paginated<Invitation>>(
    {
      url: "super-admin/invitations/",
      config: {
        params: {
          role: orUndefined(inviteRole),
          status: orUndefined(inviteStatus),
          page: invitePage,
        },
      },
    },
    {
      queryKey: ["invitations", inviteRole, inviteStatus, invitePage],
      enabled: activeTab === "invites",
    }
  );
  const { data: roleOptionsData } = useCustomQuery<Paginated<Role>>(
    { url: "super-admin/roles/", config: { params: { page_size: 100 } } },
    { queryKey: ["roles", "options"] }
  );
  const roleOptions = roleOptionsData?.results ?? [];

  const { mutateAsync: removeMember, isPending: removingMember } = useMutate({
    type: "delete",
    url: "super-admin/members/:id/",
  });
  const { mutateAsync: deleteRole, isPending: deletingRole } = useMutate({
    type: "delete",
    url: "super-admin/roles/:id/delete/",
  });
  const { mutateAsync: cancelInvite, isPending: cancellingInvite } = useMutate({
    type: "delete",
    url: "super-admin/invitations/:id/cancel/",
  });
  const { mutateAsync: resendInvite, isPending: resending } = useMutate({
    type: "post",
    url: "super-admin/invitations/:id/resend/",
  });

  const confirmCopy = pendingAction && {
    member: {
      title: "Remove Member",
      description: `Remove ${(pendingAction.item as Member).full_name} from the platform team? They will lose access.`,
      label: "Remove",
      loading: "Removing...",
      success: "Member removed successfully",
      failure: "Failed to remove member",
    },
    role: {
      title: "Delete Role",
      description: `Delete the role "${(pendingAction.item as Role).name}"? This action cannot be undone.`,
      label: "Delete",
      loading: "Deleting...",
      success: "Role deleted successfully",
      failure: "Failed to delete role",
    },
    invite: {
      title: "Cancel Invitation",
      description: `Cancel the invitation sent to ${(pendingAction.item as Invitation).email}?`,
      label: "Cancel invitation",
      loading: "Cancelling...",
      success: "Invitation cancelled",
      failure: "Failed to cancel invitation",
    },
  }[pendingAction.type];

  const handleConfirm = async () => {
    if (!pendingAction || !confirmCopy) return;
    const { type, item } = pendingAction;
    // Removing the last row of a page would leave us on a page that 404s.
    const stepBack = (data: Paginated<unknown> | undefined) => (page: number) =>
      page > 1 && data?.results.length === 1 ? page - 1 : page;

    try {
      if (type === "member") {
        await removeMember(undefined, { id: item.id });
        setMemberPage(stepBack(memberData));
        queryClient.invalidateQueries({ queryKey: ["members"] });
        queryClient.invalidateQueries({ queryKey: ["roles"] });
      } else if (type === "role") {
        await deleteRole(undefined, { id: item.id });
        setRolePage(stepBack(roleData));
        queryClient.invalidateQueries({ queryKey: ["roles"] });
      } else {
        await cancelInvite(undefined, { id: item.id });
        setInvitePage(stepBack(inviteData));
        queryClient.invalidateQueries({ queryKey: ["invitations"] });
      }
      toast.success(confirmCopy.success);
      setPendingAction(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, confirmCopy.failure));
    }
  };

  const handleResend = async (invite: Invitation) => {
    if (resending) return;
    const toastId = toast.loading("Resending invitation...");
    try {
      await resendInvite(undefined, { id: invite.id });
      toast.success(`Invitation resent to ${invite.email}`, { id: toastId });
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to resend invitation"), { id: toastId });
    }
  };

  // The members endpoint has no text search, so this narrows the loaded page.
  const term = memberSearch.trim().toLowerCase();
  const members = (memberData?.results ?? []).filter(
    (m) =>
      !term ||
      m.full_name.toLowerCase().includes(term) ||
      m.email.toLowerCase().includes(term)
  );

  const heading = (text: string) => (
    <span className="text-[#666666] font-medium">{text}</span>
  );
  const columns: ColumnDef<Member>[] = [
    {
      accessorKey: "full_name",
      header: () => heading("Name"),
      cell: ({ row }) => (
        <span className="text-[#1A1A1A] font-medium">{row.original.full_name}</span>
      ),
    },
    {
      accessorKey: "email",
      header: () => heading("Email"),
      cell: ({ row }) => <span className="text-[#666666]">{row.original.email}</span>,
    },
    {
      id: "role",
      header: () => heading("Role"),
      cell: ({ row }) => (
        <span className="inline-flex px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-[#1A1A1A] text-sm font-medium">
          {row.original.role_name}
        </span>
      ),
    },
    {
      id: "status",
      header: () => heading("Status"),
      cell: ({ row }) => (
        <span
          className={`inline-flex px-4 py-1.5 rounded-full text-xs font-medium ${
            row.original.is_active
              ? "bg-[#E8F8ED] text-[#21A249]"
              : "bg-red-200 text-red-800"
          }`}
        >
          {row.original.is_active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <div className="text-right">{heading("Actions")}</div>,
      cell: ({ row }) => (
        <div className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Actions for ${row.original.full_name}`}>
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => setViewedMemberId(row.original.id)}>
                <Eye className="w-4 h-4 mr-2" /> View
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setEditedMember(row.original)}>
                <Pencil className="w-4 h-4 mr-2" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setPendingAction({ type: "member", item: row.original })}
              >
                <Trash2 className="w-4 h-4 mr-2" /> Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const failed =
    (activeTab === "members" && membersError) ||
    (activeTab === "roles" && rolesError) ||
    (activeTab === "invites" && invitesError);

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex justify-end">
        <Button
          className="bg-primary hover:bg-primary/90 text-white rounded-lg px-6 h-11"
          onClick={() =>
            activeTab === "roles" ? setAddRoleOpen(true) : setSendInviteOpen(true)
          }
        >
          <Plus className="w-4 h-4 mr-2" />
          {activeTab === "roles" ? "Add Role" : "Send invite"}
        </Button>
      </div>

      <div className="flex border-b border-[#E5E7EB] w-full overflow-x-auto">
        <div className="flex items-center gap-4 md:gap-8 min-w-max px-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 px-1 text-base font-medium transition-colors relative ${
                activeTab === tab.id
                  ? "text-primary border-b-2 border-primary"
                  : "text-[#666666] hover:text-[#1A1A1A]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <Card className="rounded-xl overflow-hidden border border-[#E5E7EB]">
        <div className="px-6 py-4">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#1A1A1A]">
              {TABS.find((t) => t.id === activeTab)?.title}
            </h2>

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              {activeTab !== "invites" && (
                <div className="relative flex-1 lg:flex-initial lg:w-[260px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666666]" />
                  <Input
                    placeholder={
                      activeTab === "members" ? "Search this page" : "Search by role name"
                    }
                    value={activeTab === "members" ? memberSearch : roleSearch}
                    onChange={(e) => {
                      if (activeTab === "members") {
                        setMemberSearch(e.target.value);
                      } else {
                        setRoleSearch(e.target.value);
                        setRolePage(1);
                      }
                    }}
                    className="pl-9 h-10 bg-white border-[#E5E7EB] placeholder:text-[#666666] rounded-lg w-full"
                  />
                </div>
              )}
              {activeTab === "members" && (
                <>
                  <FilterSelect
                    label="All roles"
                    value={memberRole}
                    onChange={(v) => {
                      setMemberRole(v);
                      setMemberPage(1);
                    }}
                    options={roleOptions.map((r) => ({ value: r.name, label: r.name }))}
                  />
                  <FilterSelect
                    label="All statuses"
                    value={memberStatus}
                    onChange={(v) => {
                      setMemberStatus(v);
                      setMemberPage(1);
                    }}
                    options={[
                      { value: "active", label: "Active" },
                      { value: "inactive", label: "Inactive" },
                    ]}
                  />
                </>
              )}
              {activeTab === "invites" && (
                <>
                  <FilterSelect
                    label="All roles"
                    value={inviteRole}
                    onChange={(v) => {
                      setInviteRole(v);
                      setInvitePage(1);
                    }}
                    options={roleOptions.map((r) => ({ value: r.id, label: r.name }))}
                  />
                  <FilterSelect
                    label="All statuses"
                    value={inviteStatus}
                    onChange={(v) => {
                      setInviteStatus(v);
                      setInvitePage(1);
                    }}
                    options={[
                      { value: "pending", label: "Pending" },
                      { value: "accepted", label: "Accepted" },
                      { value: "expired", label: "Expired" },
                    ]}
                  />
                </>
              )}
            </div>
          </div>
        </div>

        {failed ? (
          <p className="py-16 text-center text-sm text-red-500">
            Could not load {activeTab}. Please try again.
          </p>
        ) : activeTab === "members" ? (
          <div className="overflow-x-auto">
            <DataTable
              columns={columns}
              data={members}
              isLoading={loadingMembers}
              pageCount={getTotalPages(memberData, memberPage)}
              pageIndex={memberPage - 1}
              onPaginationChange={(pageIndex) => setMemberPage(pageIndex + 1)}
            />
          </div>
        ) : activeTab === "roles" ? (
          <RoleList
            rolesData={roleData?.results ?? []}
            isLoading={loadingRoles}
            openRoleView={setViewedRole}
            openRoleEdit={(role) => setEditedRoleId(role.id)}
            openRoleDelete={(item) => setPendingAction({ type: "role", item })}
            totalPages={getTotalPages(roleData, rolePage)}
            page={rolePage}
            setPage={setRolePage}
          />
        ) : (
          <InvitesList
            invites={inviteData?.results ?? []}
            isLoading={loadingInvites}
            totalPages={getTotalPages(inviteData, invitePage)}
            page={invitePage}
            setPage={setInvitePage}
            openView={setViewedInvite}
            openSend={handleResend}
            openDelete={(item) => setPendingAction({ type: "invite", item })}
          />
        )}
      </Card>

      {viewedMemberId && (
        <MemberDetails
          memberId={viewedMemberId}
          onClose={() => setViewedMemberId(null)}
          onEdit={(member) => {
            setEditedMember(member);
            setViewedMemberId(null);
          }}
        />
      )}
      {editedMember && (
        <EditMember member={editedMember} onClose={() => setEditedMember(null)} />
      )}
      {viewedRole && (
        <RoleDetails
          selectedRole={viewedRole}
          onClose={() => setViewedRole(null)}
          onEdit={() => {
            setEditedRoleId(viewedRole.id);
            setViewedRole(null);
          }}
        />
      )}
      {editedRoleId && (
        <EditRole edit setEdit={() => setEditedRoleId(null)} roleId={editedRoleId} />
      )}
      {viewedInvite && (
        <InviteDetails invite={viewedInvite} onClose={() => setViewedInvite(null)} />
      )}
      {addRoleOpen && <AddRole add={addRoleOpen} setAdd={setAddRoleOpen} />}
      {sendInviteOpen && <SendInvite add={sendInviteOpen} setAdd={setSendInviteOpen} />}

      {confirmCopy && (
        <ConfirmDialog
          open
          onClose={() => setPendingAction(null)}
          onConfirm={handleConfirm}
          title={confirmCopy.title}
          description={confirmCopy.description}
          confirmLabel={confirmCopy.label}
          loadingText={confirmCopy.loading}
          isPending={removingMember || deletingRole || cancellingInvite}
        />
      )}
    </div>
  );
}
