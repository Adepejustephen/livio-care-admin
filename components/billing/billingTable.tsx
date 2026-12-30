"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ApiResponseError } from "@/interfaces/axios";
import type { Paginated } from "@/interfaces/super-admin";
import { getTotalPages } from "@/lib/superAdmin";

interface BillingTableProps<T> {
  title: string;
  /** Plural name of a row, such as "invoices". */
  subject: string;
  columns: string[];
  filters?: React.ReactNode;
  /** Shown instead of the rows, for example while a filter is incomplete. */
  hint?: string;
  query: {
    data?: Paginated<T>;
    isLoading: boolean;
    isError: boolean;
    error: ApiResponseError | null;
    isRefetching: boolean;
    refetch: () => void;
  };
  page: number;
  onPageChange: (page: number) => void;
  renderRow: (row: T) => React.ReactNode;
}

export default function BillingTable<T>({
  title,
  subject,
  columns,
  filters,
  hint,
  query,
  page,
  onPageChange,
  renderRow,
}: BillingTableProps<T>) {
  const rows = hint ? [] : (query.data?.results ?? []);
  const denied =
    (query.error as { response?: { status?: number } } | null)?.response?.status === 403;

  return (
    <Card className="rounded-xl">
      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] px-4 md:px-6 pb-4">
        <h2 className="text-lg font-medium">{title}</h2>
        {filters && <div className="flex flex-wrap items-end gap-3">{filters}</div>}
      </div>
      <div className="px-4 md:px-6">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column}>
                  {column || <span className="sr-only">Actions</span>}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isLoading && !hint ? (
              Array.from({ length: 5 }, (_, row) => (
                <TableRow key={row}>
                  {columns.map((column) => (
                    <TableCell key={column}>
                      <div className="h-4 bg-gray-200 rounded animate-pulse" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length}>
                  <div className="h-[360px] flex flex-col items-center justify-center gap-4">
                    <Image width={120} height={120} alt="" src="/EmptyNotification.svg" />
                    <p className="font-medium">
                      {hint ??
                        (denied
                          ? `Your role does not include access to ${subject}.`
                          : query.isError
                            ? `Could not load ${subject}.`
                            : `No ${subject} found.`)}
                    </p>
                    {!hint && query.isError && !denied && (
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={query.isRefetching}
                        loadingText="Retrying..."
                        onClick={() => query.refetch()}
                      >
                        Try again
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map(renderRow)
            )}
          </TableBody>
        </Table>
      </div>
      {rows.length > 0 && (
        <Pagination
          currentPage={page}
          totalPages={getTotalPages(query.data, page)}
          onPageChange={onPageChange}
        />
      )}
    </Card>
  );
}
