"use client";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatCampDates } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { differenceInCalendarDays, format, parseISO, startOfToday } from "date-fns";
import { CalendarIcon, ClockIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { DateRange } from "react-day-picker";

const triggerClass =
  "bg-card/60 border-input flex h-12 w-full items-center gap-3 rounded-2xl border px-4 text-left text-sm outline-none transition-[border-color,box-shadow,background-color] hover:bg-card focus-visible:border-ember focus-visible:ring-4 focus-visible:ring-ember/20 data-[invalid=true]:border-destructive data-[state=open]:border-ember data-[state=open]:ring-4 data-[state=open]:ring-ember/20";

const calendarClass = "p-0 [--cell-size:--spacing(9)]";

type Time = { h: number; m: number };

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 59];
const PRESETS: { label: string; time: Time }[] = [
  { label: "8:00 AM", time: { h: 8, m: 0 } },
  { label: "12:00 PM", time: { h: 12, m: 0 } },
  { label: "6:00 PM", time: { h: 18, m: 0 } },
  { label: "11:59 PM", time: { h: 23, m: 59 } },
];

const to12 = (h: number) => ({ hour: h % 12 === 0 ? 12 : h % 12, pm: h >= 12 });
const to24 = (hour: number, pm: boolean) => (hour % 12) + (pm ? 12 : 0);

function combine(date: Date, time: Time) {
  const d = new Date(date);
  d.setHours(time.h, time.m, 0, 0);
  return d.toISOString();
}

function TimeColumn<T extends string | number>({
  label,
  items,
  value,
  render,
  onPick,
}: {
  label: string;
  items: T[];
  value: T;
  render: (item: T) => string;
  onPick: (item: T) => void;
}) {
  return (
    <div role="listbox" aria-label={label} className="no-scrollbar flex h-56 flex-col gap-1 overflow-y-auto px-1 py-1">
      {items.map((item) => {
        const on = item === value;
        return (
          <button
            key={String(item)}
            type="button"
            role="option"
            aria-selected={on}
            data-active={on || undefined}
            onClick={() => onPick(item)}
            className={cn(
              "shrink-0 rounded-lg px-3 py-1.5 text-sm tabular-nums transition-colors",
              on ? "bg-foreground text-background font-medium" : "hover:bg-foreground/5"
            )}
          >
            {render(item)}
          </button>
        );
      })}
    </div>
  );
}

/** A moment in time (ISO string): calendar plus a time picker with common presets. */
export function DateTimePicker({
  id,
  value,
  onChange,
  defaultTime,
  placeholder = "Pick a date and time",
  invalid,
}: {
  id: string;
  value: string | null;
  onChange: (iso: string) => void;
  defaultTime: Time;
  placeholder?: string;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pendingTime, setPendingTime] = useState<Time>(defaultTime);
  const columns = useRef<HTMLDivElement>(null);
  const current = value ? parseISO(value) : null;
  const time: Time = current ? { h: current.getHours(), m: current.getMinutes() } : pendingTime;
  const { hour, pm } = to12(time.h);

  const setTime = (next: Time) => {
    if (current) onChange(combine(current, next));
    else setPendingTime(next);
  };

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() =>
      columns.current?.querySelectorAll("[data-active]").forEach((el) => el.scrollIntoView({ block: "center" }))
    );
    return () => cancelAnimationFrame(id);
  }, [open, time.h, time.m]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button id={id} type="button" data-invalid={invalid || undefined} className={triggerClass}>
          <CalendarIcon className="text-muted-foreground size-4 shrink-0" />
          {current ? (
            <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
              <span className="truncate font-medium">{format(current, "EEE d MMM yyyy")}</span>
              <span className="text-muted-foreground tabular-nums">{format(current, "h:mm a")}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-3xl p-4">
        <div className="flex flex-col gap-4 sm:flex-row">
          <Calendar
            mode="single"
            className={calendarClass}
            selected={current ?? undefined}
            defaultMonth={current ?? undefined}
            onSelect={(date) => date && onChange(combine(date, time))}
          />
          <div className="border-border flex flex-col sm:w-52 sm:border-l sm:pl-4">
            <p className="text-eyebrow text-muted-foreground flex items-center gap-1.5">
              <ClockIcon className="size-3.5" /> Time
            </p>
            <div ref={columns} className="mt-2 grid grid-cols-3 gap-1">
              <TimeColumn
                label="Hour"
                items={HOURS}
                value={hour}
                render={(h) => String(h)}
                onPick={(h) => setTime({ h: to24(h, pm), m: time.m })}
              />
              <TimeColumn
                label="Minute"
                items={MINUTES.includes(time.m) ? MINUTES : [...MINUTES, time.m].sort((a, b) => a - b)}
                value={time.m}
                render={(m) => String(m).padStart(2, "0")}
                onPick={(m) => setTime({ h: time.h, m })}
              />
              <TimeColumn
                label="AM or PM"
                items={["AM", "PM"]}
                value={pm ? "PM" : "AM"}
                render={(x) => x}
                onPick={(x) => setTime({ h: to24(hour, x === "PM"), m: time.m })}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {PRESETS.map((p) => {
                const on = p.time.h === time.h && p.time.m === time.m;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setTime(p.time)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs transition-colors",
                      on
                        ? "border-foreground bg-foreground text-background"
                        : "border-border hover:border-foreground/40"
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="border-border mt-4 flex items-center justify-between gap-3 border-t pt-3">
          <span className="text-muted-foreground text-xs">
            {current ? format(current, "EEEE d MMMM yyyy, h:mm a") : "Pick a day first"}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="bg-foreground text-background rounded-full px-4 py-1.5 text-sm font-medium"
          >
            Done
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

const toDay = (d: Date) => format(d, "yyyy-MM-dd");

/** A range of calendar days (YYYY-MM-DD), picked as first day then last day. */
export function DateRangePicker({
  id,
  start,
  end,
  onChange,
  invalid,
}: {
  id: string;
  start: string | null;
  end: string | null;
  onChange: (start: string | null, end: string | null) => void;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const range: DateRange | undefined = start
    ? { from: parseISO(start), to: end ? parseISO(end) : undefined }
    : undefined;
  const days = start && end ? differenceInCalendarDays(parseISO(end), parseISO(start)) + 1 : null;
  const label = formatCampDates(start, end);
  const dayCount = days === 1 ? "1 day" : `${days} days`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button id={id} type="button" data-invalid={invalid || undefined} className={triggerClass}>
          <CalendarIcon className="text-muted-foreground size-4 shrink-0" />
          {label ? (
            <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
              <span className="truncate font-medium">{label}</span>
              {days ? <span className="text-muted-foreground shrink-0 text-xs">{dayCount}</span> : null}
            </span>
          ) : (
            <span className="text-muted-foreground">Pick the first and last day</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-3xl p-4">
        <Calendar
          mode="range"
          numberOfMonths={2}
          className={calendarClass}
          selected={range}
          defaultMonth={range?.from ?? startOfToday()}
          onSelect={(r) => onChange(r?.from ? toDay(r.from) : null, r?.to ? toDay(r.to) : null)}
        />
        <div className="border-border mt-4 flex items-center justify-between gap-3 border-t pt-3">
          <span className="text-muted-foreground text-xs">
            {!start
              ? "Click the first day of camp"
              : !end || start === end
                ? "Now click the last day (or Done for a one-day event)"
                : `${label} · ${dayCount}`}
          </span>
          <div className="flex items-center gap-2">
            {start ? (
              <button
                type="button"
                onClick={() => onChange(null, null)}
                className="text-muted-foreground hover:text-foreground rounded-full px-3 py-1.5 text-sm"
              >
                Clear
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="bg-foreground text-background rounded-full px-4 py-1.5 text-sm font-medium"
            >
              Done
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
