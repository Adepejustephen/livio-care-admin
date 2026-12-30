import { LoadingText } from "@/components/ui/loading-text";
import { CustomSideDialog } from '../ui/custom-side-dialog'
import { CheckCircle2, Mail } from 'lucide-react'
import { Button } from '../ui/button'
import useCustomQuery from '@/hooks/useCustomQuery'
import type { Member } from '@/interfaces/super-admin'
import { formatDate } from '@/lib/superAdmin'

export const MemberDetails = ({ memberId, onClose, onEdit }: { memberId: string, onClose: () => void, onEdit: (member: Member) => void }) => {
  const { data: member, isError } = useCustomQuery<Member>(
    { url: `super-admin/members/${memberId}/` },
    { queryKey: ["members", "details", memberId] }
  );

  return (
    <CustomSideDialog title="Member" open onOpenChange={onClose} className="w-[500px]">
      {!member ? (
        <div className="h-40 flex items-center justify-center text-sm text-gray-500">
          {isError ? "Could not load this member." : <LoadingText>Loading member...</LoadingText>}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full border border-[#E5E7EB] flex items-center justify-center bg-[#FCF6FF] text-primary font-semibold">
              {member.full_name.split(" ").map((n) => n[0]).join("")}
            </div>
            <div className="flex-1">
              <div className="text-lg font-semibold text-[#1A1A1A]">{member.full_name}</div>
              <div className="mt-2 flex items-center gap-2">
                <span className="px-2 py-1 rounded-lg border border-[#E5E7EB] text-xs">{member.role_name}</span>
                <span className={`px-3 py-1 rounded-full text-xs ${member.is_active ? "bg-[#E8F8ED] text-[#21A249]" : "bg-red-200 text-red-800"}`}>
                  {member.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] divide-y">
            <div className="flex items-center justify-between py-3 px-4">
              <div className="flex items-center gap-2 text-[#666666]"><Mail className="w-4 h-4" /> Email</div>
              <span className="text-sm font-medium">{member.email}</span>
            </div>
            <div className="flex items-center justify-between py-3 px-4">
              <div className="text-[#666666]">Last Login</div>
              <span className="text-sm font-medium">{formatDate(member.last_login, "dd/MM/yyyy HH:mm")}</span>
            </div>
          </div>

          <div>
            <div className="text-[#666666] mb-2">Permissions</div>
            <div className="space-y-2">
              {(member.role_permissions ?? []).map((p) => (
                <div key={p.id} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-[#21A249]" />
                  <span>{p.name}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="flex items-center justify-between">
        <Button variant="outline" className="rounded-lg border-primary text-primary" onClick={onClose}>
          Close
        </Button>
        {member && (
          <Button className="rounded-lg" onClick={() => onEdit(member)}>
            Edit
          </Button>
        )}
      </div>
    </CustomSideDialog>
  )
}
