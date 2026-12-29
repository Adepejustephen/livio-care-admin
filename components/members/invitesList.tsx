import { LoadingText } from "@/components/ui/loading-text";
import React from 'react'
  import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {  MoreVertical, Eye, Send, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import Image from 'next/image';
import { Pagination } from '../ui/pagination';
import type { Invitation } from '@/interfaces/super-admin';

interface InvitesListProps {
  invites: Invitation[];
  isLoading: boolean;
  openView: (invite: Invitation) => void;
  openSend: (invite: Invitation) => void;
  openDelete: (invite: Invitation) => void;
  totalPages: number;
  page: number;
  setPage: (page: number) => void;
}

const statusStyles: Record<string, string> = {
  accepted: "bg-[#E8F8ED] text-[#21A249]",
  expired: "bg-red-200 text-red-800",
};

const InvitesList = ({ invites, isLoading, openView, openSend, openDelete, totalPages, page, setPage }: InvitesListProps) => {
  return (
   <div className="px-6">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB] hover:bg-[#F9FAFB] border-b border-[#E5E7EB]">
                <TableHead className="text-[#666666] font-medium">Name</TableHead>
                <TableHead className="text-[#666666] font-medium">Email</TableHead>
                <TableHead className="text-[#666666] font-medium">Role</TableHead>
                <TableHead className="text-[#666666] font-medium">Status</TableHead>
                <TableHead className="text-[#666666] font-medium">Invited by</TableHead>
                <TableHead className="text-[#666666] font-medium text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6} className="h-40 text-center text-sm text-gray-500">
                    <LoadingText>Loading invites...</LoadingText>
                  </TableCell>
                </TableRow>
              ) : invites.length > 0 ? invites.map((inv) => (
                <TableRow key={inv.id} className="border-b border-[#E5E7EB] hover:bg-[#FAFAFA]">
                  <TableCell className="text-[#1A1A1A] font-medium">{inv.full_name}</TableCell>
                  <TableCell className="text-[#666666]">{inv.email}</TableCell>
                  <TableCell>
                    <span className="inline-flex px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-[#1A1A1A] text-sm font-medium">
                      {inv.role_name}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${statusStyles[inv.status?.toLowerCase()] ?? "bg-[#FFF6E5] text-[#9C6B2D]"}`}>
                      {inv.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-[#1A1A1A]">{inv.invited_by_name}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => openView(inv)}>
                          <Eye className="w-4 h-4 mr-2" /> View
                        </DropdownMenuItem>
                        {inv.status?.toLowerCase() !== "accepted" && (
                          <>
                            <DropdownMenuItem onClick={() => openSend(inv)}>
                              <Send className="w-4 h-4 mr-2" /> Resend Invite
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openDelete(inv)}>
                              <Trash2 className="w-4 h-4 mr-2" /> Cancel Invite
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6}>
                    <div className="h-[280px] flex flex-col items-center justify-center">
                      <Image src="/EmptyNotification.svg" alt="No data" height={200} width={200} />
                      <p className="mt-3 font-medium">No invites yet!</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="py-4">
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
  )
}

export default InvitesList