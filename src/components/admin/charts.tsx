"use client";

import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { useEffect, useRef, useState } from "react";

type Tip = { x: number; y: number; value: string; label: string } | null;

function Tooltip({ tip }: { tip: Tip }) {
  if (!tip) return null;
  return (
    <div
      role="presentation"
      className="border-border bg-popover pointer-events-none fixed z-50 rounded-xl border px-3 py-2 shadow-lg"
      style={{ left: tip.x + 14, top: tip.y - 14, transform: "translateY(-100%)" }}
    >
      <p className="text-sm font-semibold tabular-nums">{tip.value}</p>
      <p className="text-muted-foreground text-xs">{tip.label}</p>
    </div>
  );
}

const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function StatTile({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="border-border bg-background/55 rounded-3xl border p-5 backdrop-blur">
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="mt-2 text-4xl font-semibold tracking-tight">{value}</p>
      {sub ? <p className="text-muted-foreground mt-1 text-xs">{sub}</p> : null}
    </div>
  );
}

/** One whole split into parts, e.g. Male / Female. */
export function SegmentedBar({
  parts,
  title,
}: {
  title: string;
  parts: { label: string; value: number; color: string }[];
}) {
  const [tip, setTip] = useState<Tip>(null);
  const total = parts.reduce((s, p) => s + p.value, 0);
  const shown = parts.filter((p) => p.value > 0);
  return (
    <figure className="viz">
      <figcaption className="text-sm font-medium">{title}</figcaption>
      {total ? (
        <div className="mt-3 flex h-7 gap-0.5" onPointerLeave={() => setTip(null)}>
          {shown.map((p) => (
            <div
              key={p.label}
              className="h-full rounded-[4px] transition-opacity hover:opacity-85"
              style={{ width: `${(p.value / total) * 100}%`, background: p.color, minWidth: 6 }}
              onPointerMove={(e) =>
                setTip({ x: e.clientX, y: e.clientY, value: `${p.value} · ${pct(p.value, total)}%`, label: p.label })
              }
            />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground mt-3 text-sm">No data yet</p>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: p.color }} />
            {p.label}
            <span className="text-muted-foreground tabular-nums">
              {p.value} · {pct(p.value, total)}%
            </span>
          </li>
        ))}
      </ul>
      <Tooltip tip={tip} />
    </figure>
  );
}

/** Horizontal bars for a single series (counts per category). */
export function BarList({
  title,
  rows,
  of,
  note,
}: {
  title: string;
  rows: { label: string; value: number }[];
  of: number;
  note?: string;
}) {
  const [tip, setTip] = useState<Tip>(null);
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <figure className="viz">
      <figcaption className="text-sm font-medium">{title}</figcaption>
      <ul className="mt-4 space-y-2.5" onPointerLeave={() => setTip(null)}>
        {rows.map((r) => (
          <li
            key={r.label}
            className="group grid grid-cols-[minmax(6rem,9rem)_1fr] items-center gap-3"
            onPointerMove={(e) =>
              setTip({ x: e.clientX, y: e.clientY, value: `${r.value} · ${pct(r.value, of)}%`, label: r.label })
            }
          >
            <span className="text-muted-foreground truncate text-sm">{r.label}</span>
            <span className="flex items-center gap-2">
              <span
                className="h-5 rounded-r-[4px] transition-opacity group-hover:opacity-85"
                style={{
                  width: `${(r.value / max) * 100}%`,
                  minWidth: r.value ? 4 : 0,
                  background: "var(--viz-accent)",
                }}
              />
              <span className="text-sm tabular-nums">{r.value}</span>
            </span>
          </li>
        ))}
      </ul>
      {note ? <p className="text-muted-foreground mt-3 text-xs">{note}</p> : null}
      <Tooltip tip={tip} />
    </figure>
  );
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

const niceMax = (n: number) => {
  if (n <= 5) return 5;
  const step = Math.pow(10, Math.floor(Math.log10(n)));
  return Math.ceil(n / step) * step;
};

/** Running total of registrations over time, with a crosshair. */
export function CumulativeChart({
  title,
  points,
}: {
  title: string;
  points: { day: string; count: number; total: number }[];
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const [tip, setTip] = useState<Tip>(null);
  const height = 220;
  const pad = { top: 16, right: 44, bottom: 28, left: 36 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;
  const max = niceMax(points.at(-1)?.total ?? 0);
  const times = points.map((p) => parseISO(p.day).getTime());
  const t0 = times[0] ?? 0;
  const span = Math.max(1, (times.at(-1) ?? 0) - t0);
  const x = (i: number) => pad.left + (points.length === 1 ? innerW / 2 : ((times[i] - t0) / span) * innerW);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.total)}`).join(" ");
  const ticks = [0, max / 2, max];
  const last = points.length - 1;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!points.length) return;
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left;
    let best = 0;
    points.forEach((_, i) => {
      if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    });
    setHover(best);
    const p = points[best];
    setTip({
      x: e.clientX,
      y: e.clientY,
      value: `${p.total} registered`,
      label: `${format(parseISO(p.day), "EEE d MMM yyyy")} · +${p.count} that day`,
    });
  };

  return (
    <figure className="viz">
      <figcaption className="text-sm font-medium">{title}</figcaption>
      <div ref={ref} className="mt-3 w-full">
        {points.length === 0 ? (
          <p className="text-muted-foreground py-10 text-sm">No registrations yet</p>
        ) : width > 0 ? (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`${title}: ${points.at(-1)!.total} registrations by ${format(parseISO(points.at(-1)!.day), "d MMMM yyyy")}`}
            onPointerMove={onMove}
            onPointerLeave={() => {
              setHover(null);
              setTip(null);
            }}
            className="touch-none overflow-visible"
          >
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth={1} />
                <text
                  x={pad.left - 8}
                  y={y(t)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted-foreground text-[11px] tabular-nums"
                >
                  {Math.round(t)}
                </text>
              </g>
            ))}
            {[0, last]
              .filter((i, k, a) => a.indexOf(i) === k)
              .map((i) => (
                <text
                  key={i}
                  x={x(i)}
                  y={height - 8}
                  textAnchor={i === 0 && last > 0 ? "start" : "end"}
                  className="fill-muted-foreground text-[11px]"
                >
                  {format(parseISO(points[i].day), "d MMM")}
                </text>
              ))}
            <path d={`${path} L${x(last)},${y(0)} L${x(0)},${y(0)} Z`} fill="var(--viz-accent)" opacity={0.1} />
            <path
              d={path}
              fill="none"
              stroke="var(--viz-accent)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {hover !== null ? (
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1={pad.top}
                y2={pad.top + innerH}
                stroke="var(--muted-foreground)"
                strokeWidth={1}
              />
            ) : null}
            {[hover ?? last].map((i) => (
              <circle
                key={i}
                cx={x(i)}
                cy={y(points[i].total)}
                r={4}
                fill="var(--viz-accent)"
                stroke="var(--background)"
                strokeWidth={2}
              />
            ))}
            <text
              x={x(last) + 10}
              y={y(points[last].total)}
              dy="0.32em"
              className="fill-foreground text-xs font-semibold tabular-nums"
            >
              {points[last].total}
            </text>
          </svg>
        ) : null}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>New</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.day}>
              <td>{p.day}</td>
              <td>{p.count}</td>
              <td>{p.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Tooltip tip={tip} />
    </figure>
  );
}

/** Columns for comparing years. */
export function ColumnChart({
  title,
  rows,
  highlight,
}: {
  title: string;
  rows: { label: string; value: number }[];
  highlight?: string;
}) {
  const [tip, setTip] = useState<Tip>(null);
  const max = niceMax(Math.max(0, ...rows.map((r) => r.value)));
  return (
    <figure className="viz">
      <figcaption className="text-sm font-medium">{title}</figcaption>
      <div className="border-border mt-6 flex h-48 items-end gap-6 border-b px-2" onPointerLeave={() => setTip(null)}>
        {rows.map((r) => (
          <div
            key={r.label}
            className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
            onPointerMove={(e) =>
              setTip({ x: e.clientX, y: e.clientY, value: `${r.value} registered`, label: `Camp ${r.label}` })
            }
          >
            <span className="text-sm font-semibold tabular-nums">{r.value}</span>
            <span
              className={cn(
                "w-6 rounded-t-[4px] transition-opacity group-hover:opacity-85",
                highlight && r.label !== highlight && "opacity-45"
              )}
              style={{
                height: `${(r.value / max) * 100}%`,
                minHeight: r.value ? 4 : 0,
                background: "var(--viz-accent)",
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-6 px-2">
        {rows.map((r) => (
          <span key={r.label} className="text-muted-foreground flex-1 text-center text-xs tabular-nums">
            {r.label}
          </span>
        ))}
      </div>
      <Tooltip tip={tip} />
    </figure>
  );
}
