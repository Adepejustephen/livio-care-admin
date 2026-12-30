"use client";

import { format } from "date-fns";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { usePeriod } from "@/hooks/usePeriod";
import { PERIODS } from "@/lib/reports";

interface PeriodPickerProps {
  value: ReturnType<typeof usePeriod>;
  label: string;
  allTime?: boolean;
}

export function PeriodPicker({ value, label, allTime }: PeriodPickerProps) {
  const { period, start, end, setStart, setEnd, changePeriod } = value;
  const periods = allTime ? [{ value: "all", label: "All time" }, ...PERIODS] : PERIODS;
  const today = format(new Date(), "yyyy-MM-dd");

  return (
    <>
      <Select value={period} onValueChange={changePeriod}>
        <SelectTrigger className="w-40 h-9 py-0 bg-white" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {periods.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {period === "custom" &&
        [
          { label: "From", value: start, onChange: setStart },
          { label: "To", value: end, onChange: setEnd },
        ].map(({ label, value, onChange }) => (
          <label key={label} className="text-xs text-[#666666]">
            {label}
            <Input
              type="date"
              value={value}
              max={today}
              onChange={(e) => onChange(e.target.value)}
              className="h-9 mt-1 bg-white"
            />
          </label>
        ))}
    </>
  );
}
