import { useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { getReportRange } from "@/lib/reports";

/** The state of a PeriodPicker. The range is null until a custom range is complete. */
export const usePeriod = (initial: string) => {
  const [period, setPeriod] = useState(initial);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const from = useDebounce(start);
  const to = useDebounce(end);
  const incomplete = period === "custom" && !(start && end);

  return {
    period,
    start,
    end,
    setStart,
    setEnd,
    changePeriod: (value: string) => {
      setPeriod(value);
      setStart("");
      setEnd("");
    },
    range: incomplete ? null : getReportRange(period, from, to),
    hint:
      !incomplete && end < start
        ? "The end date can't be before the start date."
        : "Choose a start and end date.",
  };
};
