"use client";

import { useState } from "react";
import type { AxiosError } from "axios";
import { KeyRound, MailCheck, MoreVertical, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CustomSideDialog } from "@/components/ui/custom-side-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import EmptyComponent from "@/components/ui/EmptyComponent";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import useCustomQuery from "@/hooks/useCustomQuery";
import { useDebounce } from "@/hooks/useDebounce";
import useMutate from "@/hooks/useMutate";
import type { AgencySummary, AgencyUser, Paginated } from "@/interfaces/super-admin";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate, getTotalPages, humanize } from "@/lib/superAdmin";

const COLUMNS = ["Name", "Role", "Status", "Last login", ""];

const ACTIONS = {
  "reset-access": {
    title: "Reset access",
    describe: (email: string) =>
      `This signs ${email} out of every device and emails them a password reset link that lasts 15 minutes.`,
    confirm: "Reset access",
    loading: "Resetting...",
    done: "Access reset. A password email is on its way.",
  },
  "resend-verification": {
    title: "Resend verification",
    describe: (email: string) =>
      `This emails ${email} a new verification. Any earlier invitation link stops working.`,
    confirm: "Resend",
    loading: "Sending...",
    done: "Verification email is on its way.",
  },
};

const nameOf = ({ first_name, last_name, email }: AgencyUser) =>
  [first_name, last_name].filter(Boolean).join(" ") || email;

interface OrganizationUsersProps {
  organization: AgencySummary;
  onClose: () => void;
}

export default function OrganizationUsers({ organization, onClose }: OrganizationUsersProps) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [pending, setPending] = useState<{
    action: keyof typeof ACTIONS;
    user: AgencyUser;
  } | null>(null);

  const term = useDebounce(search.trim());
  const params = {
    search: term || undefined,
    is_active: status === "all" ? undefined : status === "active",
    page,
  };
  const url = `super-admin/agencies/${organization.id}/users/`;
  const { data, isLoading, isError, error, refetch, isRefetching } = useCustomQuery<
    Paginated<AgencyUser>
  >({ url, config: { params } }, { queryKey: ["agency-users", organization.id, params] });
  const users = data?.results ?? [];
  const denied = (error as AxiosError | null)?.response?.status === 403;

  const { mutateAsync, isPending } = useMutate<unknown, object>({
    type: "post",
    url: `${url}:id/:action/`,
  });

  const run = async () => {
    if (!pending) return;
    try {
      await mutateAsync({}, { id: pending.user.id, action: pending.action });
      toast.success(ACTIONS[pending.action].done);
      setPending(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Something went wrong. Please try again."));
    }
  };

  return (
    <CustomSideDialog
      title={`${organization.agency_name} users`}
      open
      onOpenChange={onClose}
      className="w-full md:w-[720px]"
    >
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Input
            type="search"
            aria-label="Search users"
            placeholder="Search users"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="h-9 bg-[#F9FAFB] border-[#E5E7EB] pl-9 rounded-lg"
          />
          <Search className="absolute top-1/2 left-3 -translate-y-1/2 w-4 h-4 text-[#666666]" />
        </div>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="sm:w-36 h-9 py-0" aria-label="User status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All users</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isError || (!isLoading && users.length === 0) ? (
        <div className="flex flex-col items-center gap-2">
          <EmptyComponent
            variant="primary"
            text={
              denied
                ? "Your role does not include access to organization users."
                : isError
                  ? "Could not load users."
                  : "No users found."
            }
          />
          {isError && !denied && (
            <Button
              variant="outline"
              size="sm"
              isLoading={isRefetching}
              loadingText="Retrying..."
              onClick={() => refetch()}
            >
              Try again
            </Button>
          )}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              {COLUMNS.map((column) => (
                <TableHead key={column}>
                  {column || <span className="sr-only">Actions</span>}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading
              ? Array.from({ length: 5 }, (_, row) => (
                  <TableRow key={row}>
                    {COLUMNS.map((column) => (
                      <TableCell key={column}>
                        <div className="h-4 bg-gray-200 rounded animate-pulse" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <p className="font-medium">{nameOf(user)}</p>
                      <p className="text-xs text-[#666666]">{user.email}</p>
                    </TableCell>
                    <TableCell>{humanize(user.role) || "—"}</TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-3 py-1 text-xs ${
                          user.is_active ? "bg-[#E8F8ED] text-[#1B7F3B]" : "bg-red-200 text-red-800"
                        }`}
                      >
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[#666666]">
                      {user.last_login ? formatDate(user.last_login, "d MMM yyyy, HH:mm") : "Never"}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Actions for ${nameOf(user)}`}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem
                            onClick={() => setPending({ action: "reset-access", user })}
                          >
                            <KeyRound className="w-4 h-4 mr-2" /> Reset access
                          </DropdownMenuItem>
                          {!user.is_active && (
                            <DropdownMenuItem
                              onClick={() => setPending({ action: "resend-verification", user })}
                            >
                              <MailCheck className="w-4 h-4 mr-2" /> Resend verification
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      )}

      {users.length > 0 && (
        <Pagination
          currentPage={page}
          totalPages={getTotalPages(data, page)}
          onPageChange={setPage}
        />
      )}

      {pending && (
        <ConfirmDialog
          open
          title={ACTIONS[pending.action].title}
          description={ACTIONS[pending.action].describe(pending.user.email)}
          confirmLabel={ACTIONS[pending.action].confirm}
          loadingText={ACTIONS[pending.action].loading}
          destructive={pending.action === "reset-access"}
          isPending={isPending}
          onClose={() => setPending(null)}
          onConfirm={run}
        />
      )}
    </CustomSideDialog>
  );
}
