"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import {
  format,
  parseISO,
  startOfMonth,
  endOfMonth,
  subDays,
  subMonths,
} from "date-fns";
import { CalendarDays, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DateRangeFilter } from "@/components/date-range-filter";
import { cn } from "@/lib/utils";
import type { HistoryDateRange } from "../../hooks/use-product-history";

const iso = (d: Date) => format(d, "yyyy-MM-dd");

type Preset = { id: string; label: string; range: () => HistoryDateRange };

const PRESETS: Preset[] = [
  {
    id: "7d",
    label: "Last 7 days",
    range: () => ({
      startDate: iso(subDays(new Date(), 6)),
      endDate: iso(new Date()),
    }),
  },
  {
    id: "30d",
    label: "Last 30 days",
    range: () => ({
      startDate: iso(subDays(new Date(), 29)),
      endDate: iso(new Date()),
    }),
  },
  {
    id: "90d",
    label: "Last 90 days",
    range: () => ({
      startDate: iso(subDays(new Date(), 89)),
      endDate: iso(new Date()),
    }),
  },
  {
    id: "this-month",
    label: "This month",
    range: () => ({
      startDate: iso(startOfMonth(new Date())),
      endDate: iso(new Date()),
    }),
  },
  {
    id: "last-month",
    label: "Last month",
    range: () => {
      const last = subMonths(new Date(), 1);
      return {
        startDate: iso(startOfMonth(last)),
        endDate: iso(endOfMonth(last)),
      };
    },
  },
  {
    id: "this-fy",
    label: "This financial year",
    range: () => {
      // Indian financial year: 1 April – 31 March.
      const now = new Date();
      const fyStartYear =
        now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
      return { startDate: `${fyStartYear}-04-01`, endDate: iso(now) };
    },
  },
];

const display = (v: string) => format(parseISO(v), "dd MMM yyyy");

function rangeLabel(range: HistoryDateRange, presetId: string | null) {
  const preset = PRESETS.find((p) => p.id === presetId);
  if (preset) return preset.label;
  const { startDate, endDate } = range;
  if (startDate && endDate) {
    return startDate === endDate
      ? display(startDate)
      : `${display(startDate)} – ${display(endDate)}`;
  }
  if (startDate) return `From ${display(startDate)}`;
  return "All time";
}

export function HistoryDateFilter({
  value,
  onChange,
}: {
  value: HistoryDateRange;
  onChange: Dispatch<SetStateAction<HistoryDateRange>>;
}) {
  const [open, setOpen] = useState(false);
  // Remember which preset produced the range so the button can name it.
  const [presetId, setPresetId] = useState<string | null>(null);
  const active = !!(value.startDate || value.endDate);

  const applyPreset = (preset: Preset) => {
    setPresetId(preset.id);
    onChange(preset.range());
    setOpen(false);
  };

  const clear = () => {
    setPresetId(null);
    onChange({});
  };

  return (
    <div className="flex items-center gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-9 gap-2",
              active && "border-primary/40 bg-primary/5",
            )}
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            {rangeLabel(value, presetId)}
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          className="flex w-auto max-w-[calc(100vw-2rem)] flex-col gap-4 bg-white p-4 sm:flex-row"
        >
          <div className="flex flex-row flex-wrap gap-1 sm:w-44 sm:flex-col">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={cn(
                  "rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                  presetId === p.id && "bg-muted font-medium text-foreground",
                )}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                clear();
                setOpen(false);
              }}
              className={cn(
                "rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                !active && "bg-muted font-medium text-foreground",
              )}
            >
              All time
            </button>
          </div>

          <div className="sm:border-l sm:border-border sm:pl-4">
            <p className="mb-2 text-sm font-medium">Custom range</p>
            <DateRangeFilter
              startDate={value.startDate}
              endDate={value.endDate}
              onStartDateChange={(startDate) => {
                setPresetId(null);
                onChange((r) => ({ ...r, startDate }));
              }}
              onEndDateChange={(endDate) => {
                setPresetId(null);
                onChange((r) => ({ ...r, endDate }));
              }}
            />
          </div>
        </PopoverContent>
      </Popover>

      {active && (
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          aria-label="Clear date filter"
          onClick={clear}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
