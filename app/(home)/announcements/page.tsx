"use client";

import { useState } from "react";
import Image from "next/image";
import { useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { Archive, Eye, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import AnnouncementDetails from "@/components/announcements/announcementDetails";
import AnnouncementForm from "@/components/announcements/announcementForm";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Pagination } from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import useCustomQuery from "@/hooks/useCustomQuery";
import useMutate from "@/hooks/useMutate";
import type { Announcement, AnnouncementPayload, Paginated } from "@/interfaces/super-admin";
import { getAudience, getStatus } from "@/lib/announcements";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate, getTotalPages } from "@/lib/superAdmin";

const COLUMNS = ["Title", "Sent to", "Status", "Publish date", "Expires", ""];
const URL = "super-admin/announcements/:id/";

type Panel =
  | { type: "create" }
  | { type: "view" | "edit" | "archive" | "delete"; announcement: Announcement };

export default function AnnouncementsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [panel, setPanel] = useState<Panel | null>(null);
  const close = () => setPanel(null);

  const { data, isLoading, isError, error, refetch, isRefetching } = useCustomQuery<
    Paginated<Announcement>
  >(
    { url: "super-admin/announcements/", config: { params: { page } } },
    { queryKey: ["announcements", "list", page] }
  );
  const announcements = data?.results ?? [];
  const denied = (error as AxiosError | null)?.response?.status === 403;

  const { mutateAsync: update, isPending: archiving } = useMutate<unknown, AnnouncementPayload>({
    type: "patch",
    url: URL,
  });
  const { mutateAsync: remove, isPending: deleting } = useMutate({ type: "delete", url: URL });

  const archive = async ({ id }: Announcement) => {
    try {
      await update({ status: "archived" }, { id });
      toast.success("Announcement archived");
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      close();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not archive the announcement"));
    }
  };

  const destroy = async ({ id }: Announcement) => {
    try {
      await remove(undefined, { id });
      toast.success("Announcement deleted");
      if (announcements.length === 1 && page > 1) setPage(page - 1);
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      close();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not delete the announcement"));
    }
  };

  return (
    <div className="p-4 md:p-6 md:px-12">
      <Card className="rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] px-4 md:px-6 pb-4">
          <div>
            <h2 className="text-lg font-medium">Announcements</h2>
            <p className="text-sm text-[#666666]">Messages shown to organizations.</p>
          </div>
          {!denied && (
            <Button onClick={() => setPanel({ type: "create" })}>+ New Announcement</Button>
          )}
        </div>

        <div className="px-4 md:px-6 overflow-x-auto">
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
              {isLoading ? (
                Array.from({ length: 5 }, (_, row) => (
                  <TableRow key={row}>
                    {COLUMNS.map((column) => (
                      <TableCell key={column}>
                        <div className="h-4 bg-gray-200 rounded animate-pulse" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : announcements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={COLUMNS.length}>
                    <div className="h-[360px] flex flex-col items-center justify-center gap-4">
                      <Image width={120} height={120} alt="" src="/EmptyNotification.svg" />
                      <p className="font-medium">
                        {denied
                          ? "Your role does not include access to announcements."
                          : isError
                            ? "Could not load announcements."
                            : "No announcements yet."}
                      </p>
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
                  </TableCell>
                </TableRow>
              ) : (
                announcements.map((announcement) => {
                  const status = getStatus(announcement);
                  return (
                    <TableRow key={announcement.id}>
                      <TableCell className="max-w-[280px] truncate font-medium text-[#1A1A1A]">
                        {announcement.title}
                      </TableCell>
                      <TableCell>{getAudience(announcement)}</TableCell>
                      <TableCell>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-[#666666]">
                        {formatDate(announcement.publish_at, "d MMM yyyy, HH:mm")}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-[#666666]">
                        {announcement.expires_at
                          ? formatDate(announcement.expires_at, "d MMM yyyy, HH:mm")
                          : "Never"}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Actions for ${announcement.title}`}
                            >
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem
                              onClick={() => setPanel({ type: "view", announcement })}
                            >
                              <Eye className="w-4 h-4 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setPanel({ type: "edit", announcement })}
                            >
                              <Pencil className="w-4 h-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            {announcement.status === "published" && (
                              <DropdownMenuItem
                                onClick={() => setPanel({ type: "archive", announcement })}
                              >
                                <Archive className="w-4 h-4 mr-2" /> Archive
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => setPanel({ type: "delete", announcement })}
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {announcements.length > 0 && (
          <Pagination
            currentPage={page}
            totalPages={getTotalPages(data, page)}
            onPageChange={setPage}
          />
        )}
      </Card>

      {panel?.type === "create" && <AnnouncementForm onClose={close} />}
      {panel?.type === "edit" && (
        <AnnouncementForm announcement={panel.announcement} onClose={close} />
      )}
      {panel?.type === "view" && (
        <AnnouncementDetails
          announcement={panel.announcement}
          onClose={close}
          onEdit={(announcement) => setPanel({ type: "edit", announcement })}
        />
      )}
      {panel?.type === "archive" && (
        <ConfirmDialog
          open
          destructive={false}
          title="Archive announcement"
          description={`Organizations will no longer see "${panel.announcement.title}".`}
          confirmLabel="Archive"
          loadingText="Archiving..."
          isPending={archiving}
          onClose={close}
          onConfirm={() => archive(panel.announcement)}
        />
      )}
      {panel?.type === "delete" && (
        <ConfirmDialog
          open
          title="Delete announcement"
          description={`"${panel.announcement.title}" will be permanently deleted. This can't be undone.`}
          confirmLabel="Delete"
          loadingText="Deleting..."
          isPending={deleting}
          onClose={close}
          onConfirm={() => destroy(panel.announcement)}
        />
      )}
    </div>
  );
}
