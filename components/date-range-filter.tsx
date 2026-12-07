"use client";

import { format, parseISO } from "date-fns";
import type { DateRange } from "react-day-picker";

import { Calendar } from "@/components/ui/calendar";

type DateRangeFilterProps = {
  startDate?: string;
  endDate?: string;
  onStartDateChange: (value?: string) => void;
  onEndDateChange: (value?: string) => void;
};

const toDateString = (date?: Date) =>
  date ? format(date, "yyyy-MM-dd") : undefined;

const toDisplay = (value?: string) =>
  value ? format(parseISO(value), "dd MMM yyyy") : undefined;

/**
 * Range calendar for list filters. Dates are emitted as "yyyy-MM-dd" strings,
 * and the calendar always keeps start <= end, so an inverted range can't be
 * entered.
 */
export function DateRangeFilter({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}: DateRangeFilterProps) {
  const selected: DateRange | undefined = startDate
    ? {
        from: parseISO(startDate),
        to: endDate ? parseISO(endDate) : undefined,
      }
    : undefined;

  const handleSelect = (range?: DateRange) => {
    onStartDateChange(toDateString(range?.from));
    onEndDateChange(toDateString(range?.to));
  };

  const summary = startDate
    ? endDate && endDate !== startDate
      ? `${toDisplay(startDate)} – ${toDisplay(endDate)}`
      : toDisplay(startDate)
    : "Any date";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{summary}</span>

        {startDate && (
          <button
            type="button"
            onClick={() => handleSelect(undefined)}
            className="text-xs font-medium text-primary hover:underline"
          >
            Clear dates
          </button>
        )}
      </div>

      <Calendar
        mode="range"
        selected={selected}
        onSelect={handleSelect}
        defaultMonth={selected?.from}
        captionLayout="dropdown"
        className="mx-auto rounded-md border"
      />
    </div>
  );
}
