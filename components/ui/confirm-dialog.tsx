"use client";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  loadingText?: string;
  isPending?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  dismissLabel?: string;
  /** Fields to fill in before confirming. */
  children?: React.ReactNode;
}

// The confirm control is a plain Button so the dialog stays open while the
// request runs, and stays open if it fails.
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  loadingText,
  isPending = false,
  destructive = true,
  disabled = false,
  dismissLabel = "Cancel",
  children,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{dismissLabel}</AlertDialogCancel>
          <Button
            onClick={onConfirm}
            disabled={isPending || disabled}
            isLoading={isPending}
            loadingText={loadingText}
            className={destructive ? "bg-red-600 hover:bg-red-700 text-white" : ""}
          >
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
