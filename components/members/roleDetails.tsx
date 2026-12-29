import { Button } from '../ui/button'
import { CheckCircle2 } from 'lucide-react'
import { CustomSideDialog } from '../ui/custom-side-dialog'
import useCustomQuery from '@/hooks/useCustomQuery'
import type { Role } from '@/interfaces/super-admin'

const RoleDetails = ({ selectedRole, onClose, onEdit }: { selectedRole: Role, onClose: () => void, onEdit: () => void }) => {
  // Show the row we already have while the full role loads
  const { data } = useCustomQuery<Role>(
    { url: `super-admin/roles/${selectedRole.id}/` },
    { queryKey: ["roles", "details", selectedRole.id] }
  );
  const role = data ?? selectedRole;

  return (
    <div>
          <CustomSideDialog title="Role" open onOpenChange={onClose} className="w-[500px]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#E6F0FE] text-primary flex items-center justify-center font-semibold">
                {role.name[0]}
              </div>
              <div>
                <div className="text-lg font-semibold text-[#1A1A1A]">{role.name}</div>
                <div className="text-sm text-[#666666]">{role.description}</div>
              </div>
            </div>
            <div>
              
            </div>
            <div className="text-sm">
              <span className="text-[#666666]">Total members</span>
              <div className="font-medium text-[#1A1A1A]">{role.no_of_members}</div>
            </div>
          </div>

          <div>
            <div className="font-medium mb-2">Permissions</div>
            <div className="space-y-2 grid grid-cols-2 gap-2">
              {(role.priviledges ?? []).map((p, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-[#21A249]" />
                  <span>{p.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            <Button variant="outline" className="rounded-lg border-primary text-primary" onClick={onClose}>Close</Button>
            <Button className="bg-primary text-white rounded-lg" onClick={onEdit}>Edit</Button>
          </div>
        </CustomSideDialog>
    </div>
  )
}

export default RoleDetails