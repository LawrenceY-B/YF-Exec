"use client";

import { cardClass, secondaryButton } from "@/components/admin/admin-ui";
import { BarList, ColumnChart, CumulativeChart, SegmentedBar, StatTile } from "@/components/admin/charts";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ageBreakdown, ageOf, formatCedis, genderOf, nameOf, timeline, yes } from "@/lib/registrations";
import { cn } from "@/lib/utils";
import { Attendee, AttendeeSummary, FormStructure, FormSummary } from "@/models/admin";
import { downloadAttendees, downloadDoc, getAttendees, getForm, listForms } from "@/services/api/admin.api";
import { useAdminSession } from "@/store/admin-session.store";
import { differenceInCalendarDays, format, formatDistanceToNow, isValid, parseISO } from "date-fns";
import { ArrowRightIcon, DownloadIcon, LoaderCircleIcon, RotateCcwIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

type YearData = { summary: AttendeeSummary; attendees: Attendee[] };

const FILTERS = [
  { id: "all", label: "Everyone", test: () => true },
  { id: "minor", label: "Under 18", test: (a: Attendee) => (ageOf(a.details) ?? 99) < 18 },
  {
    id: "medical",
    label: "Medical or allergies",
    test: (a: Attendee) => yes(a.details.conditions) || yes(a.details.allergies),
  },
  { id: "first", label: "First time", test: (a: Attendee) => yes(a.details.firstTime) },
  { id: "support", label: "Need support", test: (a: Attendee) => yes(a.details.support) },
] as const;

const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "0%");

const humanise = (key: string) =>
  key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/\bdob\b/i, "Date of birth");

function formatAnswer(value: unknown) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const d = parseISO(value);
    if (isValid(d)) return format(d, value.length > 10 ? "d MMM yyyy, h:mm a" : "d MMMM yyyy");
  }
  return String(value);
}

function AnswersDialog({
  attendee,
  schema,
  onClose,
}: {
  attendee: Attendee | null;
  schema: FormStructure | null;
  onClose: () => void;
}) {
  if (!attendee) return null;
  const d = attendee.details;
  const filled = (v: unknown) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length);
  const sections = schema
    ? schema.sections
        .map((s) => ({
          title: s.title,
          rows: s.fields
            .filter((f) => f.id !== "timestamp" && filled(d[f.id ?? ""]))
            .map((f) => ({ label: f.label, value: d[f.id ?? ""] })),
        }))
        .filter((s) => s.rows.length)
    : [
        {
          title: "Answers",
          rows: Object.entries(d)
            .filter(([key, v]) => key !== "timestamp" && filled(v))
            .map(([key, value]) => ({ label: humanise(key), value })),
        },
      ];
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        data-lenis-prevent
        className="max-h-[calc(100svh-2rem)] overflow-y-auto rounded-[1.75rem] sm:max-w-xl"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-normal">{nameOf(d)}</DialogTitle>
          <DialogDescription>
            Registered {format(parseISO(attendee.submittedAt), "EEEE d MMMM yyyy, h:mm a")}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 space-y-6">
          {sections.map((s) => (
            <section key={s.title}>
              <h3 className="text-eyebrow text-muted-foreground">{s.title}</h3>
              <dl className="divide-border mt-2 divide-y">
                {s.rows.map((r) => (
                  <div
                    key={r.label}
                    className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:gap-4"
                  >
                    <dt className="text-muted-foreground text-sm">{r.label}</dt>
                    <dd className="text-sm break-words">{formatAnswer(r.value)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Downloads({ token, year, total, health }: { token: string; year: number; total: number; health: number }) {
  const [busy, setBusy] = useState<string | null>(null);
  const run = (id: string, fn: () => Promise<void>) => async () => {
    setBusy(id);
    try {
      await fn();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't download that file");
    } finally {
      setBusy(null);
    }
  };
  const files = [
    {
      id: "registrations",
      title: "Registrations",
      body: "Everyone and all their answers, with sheets for male, female, medical and under 18.",
      action: () => downloadAttendees(token, year),
    },
    {
      id: "health",
      title: "Health list",
      body: `${health} ${health === 1 ? "camper" : "campers"} with a condition or allergy, with emergency contacts.`,
      action: () => downloadDoc(token, year, "health"),
    },
    {
      id: "attendance",
      title: "Attendance sheets",
      body: "Tick sheets for boys and girls, one column per camp day.",
      action: () => downloadDoc(token, year, "attendance"),
    },
  ];
  const tile =
    "border-border bg-background/55 group flex flex-col rounded-3xl border p-5 text-left backdrop-blur transition-colors hover:border-foreground/30 disabled:pointer-events-none disabled:opacity-50";
  return (
    <section aria-labelledby="downloads-title" className="mt-6">
      <h2 id="downloads-title" className="sr-only">
        Downloads
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {files.map((f) => (
          <button key={f.id} type="button" onClick={run(f.id, f.action)} disabled={!total || !!busy} className={tile}>
            <span className="flex items-center justify-between gap-3">
              <span className="font-medium">{f.title}</span>
              {busy === f.id ? (
                <LoaderCircleIcon className="size-4 animate-spin" />
              ) : (
                <DownloadIcon className="text-muted-foreground group-hover:text-foreground size-4 transition-colors" />
              )}
            </span>
            <span className="text-muted-foreground mt-1 flex-1 text-sm">{f.body}</span>
            <span className="text-eyebrow text-muted-foreground mt-4">Excel</span>
          </button>
        ))}
        <Link
          href={`/admin/registrations/rooms?year=${year}`}
          aria-disabled={!total}
          className={cn(
            tile,
            "bg-foreground text-background hover:border-foreground",
            !total && "pointer-events-none opacity-50"
          )}
        >
          <span className="flex items-center justify-between gap-3">
            <span className="font-medium">Room allocation</span>
            <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="mt-1 flex-1 text-sm opacity-70">
            Enter your rooms and get a draft plan to print or download.
          </span>
          <span className="text-eyebrow mt-4 opacity-70">Plan rooms</span>
        </Link>
      </div>
    </section>
  );
}

function YearView({ year, data, token }: { year: number; data: YearData; token: string }) {
  const { summary: s, attendees } = data;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [open, setOpen] = useState<Attendee | null>(null);
  const [schema, setSchema] = useState<FormStructure | null>(null);

  useEffect(() => {
    let cancelled = false;
    getForm(token, year)
      .then((f) => !cancelled && setSchema(f.schema))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [token, year]);

  const points = useMemo(() => timeline(attendees), [attendees]);
  const ages = useMemo(() => ageBreakdown(attendees), [attendees]);
  const medical = attendees.filter((a) => yes(a.details.conditions) || yes(a.details.allergies)).length;
  const lastWeek = attendees.filter((a) => differenceInCalendarDays(new Date(), parseISO(a.submittedAt)) < 7).length;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const test = FILTERS.find((f) => f.id === filter)!.test;
    return [...attendees]
      .filter((a) => test(a))
      .filter((a) => {
        if (!q) return true;
        const d = a.details;
        return [nameOf(d), d.email, d.phoneNumber].some((v) =>
          String(v ?? "")
            .toLowerCase()
            .includes(q)
        );
      })
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }, [attendees, query, filter]);

  return (
    <>
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatTile
          label="Registered"
          value={s.total}
          sub={lastWeek ? `+${lastWeek} in the last 7 days` : "None in the last 7 days"}
        />
        <StatTile label="First time at camp" value={s.firstTimers} sub={`${pct(s.firstTimers, s.total)} of campers`} />
        <StatTile label="Under 18" value={s.minors.total} sub="Need a consent form" />
        <StatTile
          label="Medical or allergies"
          value={medical}
          sub={`${s.medicalConditions} conditions · ${s.allergies} allergies`}
        />
        <StatTile
          label="Need help paying"
          value={s.needSupport}
          sub={s.supportRequested ? `${formatCedis(s.supportRequested)} requested` : "No amounts given"}
        />
      </div>

      <Downloads token={token} year={year} total={s.total} health={medical} />

      <div className={cn(cardClass, "mt-6 grid gap-10 p-6 md:p-8 lg:grid-cols-2")}>
        <div className="lg:col-span-2">
          <CumulativeChart title="Registrations over time" points={points} />
        </div>
        <SegmentedBar
          title="Gender"
          parts={[
            { label: "Male", value: s.male, color: "var(--viz-1)" },
            { label: "Female", value: s.female, color: "var(--viz-2)" },
            ...(s.notStated ? [{ label: "Not stated", value: s.notStated, color: "var(--muted-foreground)" }] : []),
          ]}
        />
        <SegmentedBar
          title="Home church"
          parts={[
            { label: "LIC", value: s.licMembers, color: "var(--viz-1)" },
            { label: "Another church", value: s.otherChurch, color: "var(--viz-2)" },
          ]}
        />
        {s.availability.length ? (
          <BarList
            title="Camp days"
            rows={s.availability.map((d) => ({ label: d.option, value: d.count }))}
            of={s.total}
          />
        ) : null}
        <BarList
          title="Age"
          rows={ages.rows}
          of={s.total}
          note={ages.unknown ? `${ages.unknown} without a date of birth or age` : undefined}
        />
      </div>

      <section aria-labelledby="people-title" className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="people-title" className="font-display text-3xl">
            Who&apos;s registered <span className="text-muted-foreground text-base tabular-nums">{list.length}</span>
          </h2>
          <div className="flex items-center gap-2">
            <label className="border-border bg-background/50 flex h-10 w-64 items-center gap-2 rounded-full border px-4 backdrop-blur">
              <SearchIcon className="text-muted-foreground size-4" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email or phone"
                aria-label="Search registrations"
                className="w-full bg-transparent text-sm outline-none"
              />
            </label>
          </div>
        </div>
        <div role="radiogroup" aria-label="Filter" className="mt-4 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                filter === f.id
                  ? "bg-foreground text-background border-foreground"
                  : "border-border hover:border-foreground/40"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="border-border mt-4 overflow-x-auto rounded-2xl border">
          <table className="w-full text-sm">
            <thead className="bg-foreground/[0.03] text-muted-foreground text-left">
              <tr>
                {["Name", "Gender", "Age", "Phone", "Church", "Registered"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {list.map((a) => {
                const d = a.details;
                const age = ageOf(d);
                return (
                  <tr
                    key={a.submittedAt + nameOf(d)}
                    tabIndex={0}
                    onClick={() => setOpen(a)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(a))}
                    className="hover:bg-foreground/[0.03] focus-visible:bg-foreground/[0.05] cursor-pointer outline-none"
                  >
                    <td className="px-4 py-3 font-medium">{nameOf(d)}</td>
                    <td className="px-4 py-3">{genderOf(d)}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {age ?? "—"}
                      {age !== null && age < 18 ? <span className="text-ember ml-1 text-xs">minor</span> : null}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{String(d.phoneNumber ?? "—")}</td>
                    <td className="px-4 py-3">
                      {d.homeChurch === "Other" ? String(d.otherChurch || "Other") : String(d.homeChurch ?? "—")}
                    </td>
                    <td
                      className="text-muted-foreground px-4 py-3"
                      title={format(parseISO(a.submittedAt), "d MMM yyyy, h:mm a")}
                    >
                      {formatDistanceToNow(parseISO(a.submittedAt), { addSuffix: true })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!list.length ? (
            <p className="text-muted-foreground p-8 text-center text-sm">
              {attendees.length ? "No one matches that search or filter." : "No one has registered yet."}
            </p>
          ) : null}
        </div>
      </section>

      <AnswersDialog attendee={open} schema={schema} onClose={() => setOpen(null)} />
    </>
  );
}

function AllYearsView({
  forms,
  cache,
  highlight,
}: {
  forms: FormSummary[];
  cache: Map<number, YearData>;
  highlight?: number;
}) {
  const years = [...forms].sort((a, b) => a.year - b.year);
  const rows = [...forms].sort((a, b) => b.year - a.year).filter((f) => f.submissions > 0);
  return (
    <>
      <div className={cn(cardClass, "mt-10 p-6 md:p-8")}>
        <ColumnChart
          title="Registrations per camp"
          rows={years.map((f) => ({ label: String(f.year), value: f.submissions }))}
          highlight={highlight ? String(highlight) : undefined}
        />
      </div>
      <div className="border-border mt-6 overflow-x-auto rounded-2xl border">
        <table className="w-full text-sm">
          <caption className="sr-only">Camps compared</caption>
          <thead className="bg-foreground/[0.03] text-muted-foreground text-left">
            <tr>
              {["Camp", "Registered", "Male", "Female", "First time", "Under 18", "Need support", "From LIC"].map(
                (h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-medium">
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-border divide-y tabular-nums">
            {rows.map((f) => {
              const s = cache.get(f.year)?.summary;
              const cell = (v?: number) =>
                s ? v : <LoaderCircleIcon className="text-muted-foreground size-3.5 animate-spin" />;
              return (
                <tr key={f.year}>
                  <th scope="row" className="px-4 py-3 text-left font-semibold">
                    {f.year}
                  </th>
                  <td className="px-4 py-3">{f.submissions}</td>
                  <td className="px-4 py-3">{cell(s?.male)}</td>
                  <td className="px-4 py-3">{cell(s?.female)}</td>
                  <td className="px-4 py-3">{cell(s?.firstTimers)}</td>
                  <td className="px-4 py-3">{cell(s?.minors.total)}</td>
                  <td className="px-4 py-3">{cell(s?.needSupport)}</td>
                  <td className="px-4 py-3">{cell(s?.licMembers)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length ? (
          <p className="text-muted-foreground p-8 text-center text-sm">No registrations in any year yet.</p>
        ) : null}
      </div>
    </>
  );
}

function Registrations() {
  const token = useAdminSession((s) => s.token)!;
  const router = useRouter();
  const params = useSearchParams();
  const [forms, setForms] = useState<FormSummary[] | null>(null);
  const [cache, setCache] = useState<Map<number, YearData>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listForms(token)
      .then((f) => !cancelled && setForms(f))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Couldn't load forms"));
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey]);

  const live = forms?.find((f) => f.status === "published");
  const fallback =
    live?.year ?? [...(forms ?? [])].sort((a, b) => b.year - a.year).find((f) => f.submissions > 0)?.year;
  const param = params.get("year");
  const selected: number | "all" | undefined = param === "all" ? "all" : param ? Number(param) : fallback;

  const needed = useMemo(() => {
    if (!forms || selected === undefined) return [];
    return selected === "all" ? forms.filter((f) => f.submissions > 0).map((f) => f.year) : [selected];
  }, [forms, selected]);

  useEffect(() => {
    let cancelled = false;
    for (const year of needed) {
      if (cache.has(year)) continue;
      getAttendees(token, year)
        .then((data) => !cancelled && setCache((c) => new Map(c).set(year, data)))
        .catch((err) => !cancelled && setError(err instanceof Error ? err.message : `Couldn't load ${year}`));
    }
    return () => {
      cancelled = true;
    };
  }, [needed, cache, token, reloadKey]);

  const choose = (value: number | "all") => router.replace(`/admin/registrations?year=${value}`, { scroll: false });
  const yearData = typeof selected === "number" ? cache.get(selected) : undefined;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-eyebrow text-muted-foreground">Camp registration</p>
          <h1 className="mt-2 text-[clamp(3rem,7vw,6rem)] leading-[0.9] font-semibold tracking-[-0.05em]">
            Registrations<span className="text-ember">.</span>
          </h1>
        </div>
        {forms?.length ? (
          <div
            role="radiogroup"
            aria-label="Camp year"
            className="bg-foreground/5 flex flex-wrap gap-1 rounded-full p-1"
          >
            {[...forms]
              .sort((a, b) => b.year - a.year)
              .map((f) => (
                <button
                  key={f.year}
                  type="button"
                  role="radio"
                  aria-checked={selected === f.year}
                  onClick={() => choose(f.year)}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm tabular-nums transition-colors",
                    selected === f.year
                      ? "bg-foreground text-background font-medium"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {f.year}
                  {f.status === "published" ? <span className="text-ember ml-1">•</span> : null}
                </button>
              ))}
            <button
              type="button"
              role="radio"
              aria-checked={selected === "all"}
              onClick={() => choose("all")}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm transition-colors",
                selected === "all"
                  ? "bg-foreground text-background font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All years
            </button>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className={cn(cardClass, "mt-10 flex flex-col items-start gap-4 p-8")}>
          <p className="text-destructive">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setCache(new Map());
              setReloadKey((k) => k + 1);
            }}
            className={secondaryButton}
          >
            <RotateCcwIcon className="size-3.5" /> Try again
          </button>
        </div>
      ) : !forms ? (
        <p role="status" className="text-muted-foreground mt-10 flex items-center gap-2 text-sm">
          <LoaderCircleIcon className="size-4 animate-spin" /> Loading…
        </p>
      ) : selected === undefined ? (
        <p className="text-muted-foreground mt-10">No camp forms yet.</p>
      ) : selected === "all" ? (
        <AllYearsView forms={forms} cache={cache} highlight={live?.year} />
      ) : yearData ? (
        <YearView key={selected} year={selected} data={yearData} token={token} />
      ) : (
        <p role="status" className="text-muted-foreground mt-10 flex items-center gap-2 text-sm">
          <LoaderCircleIcon className="size-4 animate-spin" /> Loading {selected}…
        </p>
      )}
    </div>
  );
}

export default function RegistrationsPage() {
  return (
    <Suspense>
      <Registrations />
    </Suspense>
  );
}
