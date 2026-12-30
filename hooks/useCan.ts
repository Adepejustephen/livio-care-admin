import { useUser } from "@/store";
import { hasPrivilege } from "@/lib/permissions";

/** Whether the signed-in member holds every one of the given privileges. */
export const useCan = () => {
  const user = useUser();
  return (...names: string[]) => names.every((name) => hasPrivilege(user, name));
};
