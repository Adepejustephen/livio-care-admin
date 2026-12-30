"use client";

import { Card } from "@/components/ui/card";
import type { ApiResponseError } from "@/interfaces/axios";
import { cn } from "@/lib/utils";

export function PanelMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[200px] h-full flex items-center justify-center text-sm text-gray-500">
      {children}
    </div>
  );
}

const statusOf = (error: ApiResponseError | null) =>
  (error as { response?: { status?: number } } | null)?.response?.status;

interface PanelProps {
  title: string;
  /** Shown on the right of the title. */
  action?: React.ReactNode;
  query: { isLoading: boolean; isError: boolean; error: ApiResponseError | null };
  /** Completes "Could not load …". */
  subject: string;
  /** Shown instead of the content when there is nothing to show. */
  empty?: string | false;
  className?: string;
  children: React.ReactNode;
}

/** A dashboard card that takes care of its own loading, error and empty states. */
export function Panel({ title, action, query, subject, empty, className, children }: PanelProps) {
  return (
    <Card className={cn("p-6", className)}>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {query.isLoading ? (
        <div className="h-[300px] bg-gray-100 rounded animate-pulse" />
      ) : query.isError ? (
        <PanelMessage>
          {statusOf(query.error) === 403
            ? "Your role does not include access to this."
            : `Could not load ${subject}.`}
        </PanelMessage>
      ) : empty ? (
        <PanelMessage>{empty}</PanelMessage>
      ) : (
        children
      )}
    </Card>
  );
}
