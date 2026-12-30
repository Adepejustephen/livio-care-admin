"use client";

import { Card } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  bg: string;
  loading: boolean;
  children?: React.ReactNode;
}

export function StatCard({ label, value, icon: Icon, bg, loading, children }: StatCardProps) {
  return (
    <Card className="gap-0 px-4 py-6 shadow border-gray-100" style={{ backgroundColor: bg }}>
      <div className="flex items-center gap-2 text-sm font-medium mb-3">
        <div className="rounded-full p-1.5 bg-white text-primary">
          <Icon className="w-4 h-4" aria-hidden />
        </div>
        {label}
      </div>
      {loading ? (
        <div className="h-8 bg-gray-200 rounded animate-pulse" />
      ) : (
        <>
          <div className="text-2xl font-semibold break-words">{value}</div>
          {children}
        </>
      )}
    </Card>
  );
}
