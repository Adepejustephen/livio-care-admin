import {
  Dialog,
  DialogContent,
//   DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import Spinner from "@/components/ui/spinner";

interface LoadingDialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  message?: string;
}

export function LoadingDialog({ open, onOpenChange, message = "Loading..." }: LoadingDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md items-center">
        {/* <DialogHeader className="text-center space-y-4">
        </DialogHeader> */}
          <DialogTitle>{message}</DialogTitle>
        <div className="flex justify-center items-center py-4">
          <Spinner size={32} className="text-primary" />
        </div>
      </DialogContent>
    </Dialog>
  );
}