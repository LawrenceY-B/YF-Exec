"use client";

import { cardClass, primaryButton, secondaryButton } from "@/components/admin/admin-ui";
import { cn } from "@/lib/utils";
import { CampDocsOverview, RoomInput, RoomPlan, RoomRules } from "@/models/admin";
import { downloadRooms, getDocsOverview, planRooms } from "@/services/api/admin.api";
import { ApiError } from "@/services/api/http";
import { useAdminSession } from "@/store/admin-session.store";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckIcon,
  DownloadIcon,
  LoaderCircleIcon,
  PlusIcon,
  PrinterIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";

const tableClass = "w-full border-collapse text-sm";
const th = "border-border border px-3 py-2 text-left font-medium";
const td = "border-border border px-3 py-2 align-top";

function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(0);
  useEffect(() => {
    let cancelled = false;
    load()
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Couldn't load this"));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, key]);
  const retry = () => {
    setError(null);
    setData(null);
    setKey((k) => k + 1);
  };
  return { data, error, retry };
}

function Loading({ what }: { what: string }) {
  return (
    <p role="status" className="text-muted-foreground flex items-center gap-2 py-10 text-sm">
      <LoaderCircleIcon className="size-4 animate-spin" /> Loading {what}…
    </p>
  );
}

function Failed({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 py-8">
      <p className="text-destructive">{message}</p>
      <button type="button" onClick={retry} className={secondaryButton}>
        <RotateCcwIcon className="size-3.5" /> Try again
      </button>
    </div>
  );
}

function DocActions({ onExcel, busy, disabled }: { onExcel: () => void; busy: boolean; disabled?: boolean }) {
  return (
    <div data-print-hide className="flex gap-2">
      <button type="button" onClick={() => window.print()} disabled={disabled} className={secondaryButton}>
        <PrinterIcon className="size-3.5" /> Print
      </button>
      <button type="button" onClick={onExcel} disabled={busy || disabled} className={secondaryButton}>
        {busy ? <LoaderCircleIcon className="size-3.5 animate-spin" /> : <DownloadIcon className="size-3.5" />} Excel
      </button>
    </div>
  );
}

function useDownload(fn: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't download");
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

const roomsKey = (year: number) => `yf-rooms:${year}`;

function RoomsTab({ token, year, overview }: { token: string; year: number; overview: CampDocsOverview }) {
  const limits = overview.roomLimits;
  const [rooms, setRooms] = useState<RoomInput[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(roomsKey(year)) ?? "[]") as RoomInput[];
    } catch {
      return [];
    }
  });
  const [rules, setRules] = useState<RoomRules>(overview.roomRules);
  const [plan, setPlan] = useState<RoomPlan | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [bulk, setBulk] = useState<{ count: number; capacity: number; gender: "Male" | "Female" }>({
    count: 4,
    capacity: 6,
    gender: "Male",
  });
  const dl = useDownload(() => downloadRooms(token, year, rooms, rules));

  useEffect(() => {
    localStorage.setItem(roomsKey(year), JSON.stringify(rooms));
  }, [rooms, year]);

  const update = (i: number, patch: Partial<RoomInput>) =>
    setRooms((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const addRooms = () => {
    const prefix = bulk.gender === "Male" ? "Boys" : "Girls";
    const existing = rooms.filter((r) => r.gender === bulk.gender).length;
    setRooms((r) => [
      ...r,
      ...Array.from({ length: bulk.count }, (_, i) => ({
        name: `${prefix} ${existing + i + 1}`,
        capacity: bulk.capacity,
        gender: bulk.gender,
      })),
    ]);
  };
  const beds = (g: "Male" | "Female") =>
    rooms.filter((r) => r.gender === g).reduce((s, r) => s + (Number(r.capacity) || 0), 0);

  const allocate = async () => {
    setBusy(true);
    setErrors({});
    try {
      setPlan(await planRooms(token, year, rooms, rules));
    } catch (err) {
      if (err instanceof ApiError && err.errors.length) {
        setErrors(Object.fromEntries(err.errors.map((e) => [e.path, e.message])));
      } else {
        toast.error(err instanceof Error ? err.message : "Couldn't allocate rooms");
      }
    } finally {
      setBusy(false);
    }
  };

  const numberInput =
    "border-input bg-card/70 h-10 w-full rounded-xl border px-3 text-sm tabular-nums outline-none focus-visible:border-ember focus-visible:ring-4 focus-visible:ring-ember/20";

  return (
    <div>
      <div data-print-hide className="grid gap-8 lg:grid-cols-[1fr_18rem]">
        <div>
          <p className="text-muted-foreground text-sm">
            Enter the rooms you have. Campers are only placed with their own gender. This is a draft: nothing is saved
            on the server, but your room list is kept on this computer.
          </p>

          <div className="border-border mt-5 flex flex-wrap items-end gap-3 rounded-2xl border p-4">
            <label className="text-sm">
              <span className="text-muted-foreground mb-1 block text-xs">Add</span>
              <input
                type="number"
                min={1}
                max={50}
                value={bulk.count}
                onChange={(e) => setBulk({ ...bulk, count: Math.max(1, Number(e.target.value)) })}
                className={cn(numberInput, "w-20")}
              />
            </label>
            <label className="text-sm">
              <span className="text-muted-foreground mb-1 block text-xs">rooms for</span>
              <select
                value={bulk.gender}
                onChange={(e) => setBulk({ ...bulk, gender: e.target.value as "Male" | "Female" })}
                className={cn(numberInput, "w-28")}
              >
                <option value="Male">boys</option>
                <option value="Female">girls</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="text-muted-foreground mb-1 block text-xs">with beds each</span>
              <input
                type="number"
                min={limits.minCapacity}
                max={limits.maxCapacity}
                value={bulk.capacity}
                onChange={(e) => setBulk({ ...bulk, capacity: Math.max(1, Number(e.target.value)) })}
                className={cn(numberInput, "w-20")}
              />
            </label>
            <button
              type="button"
              onClick={addRooms}
              disabled={rooms.length + bulk.count > limits.maxRooms}
              className={cn(secondaryButton, "h-10")}
            >
              <PlusIcon className="size-3.5" /> Add
            </button>
          </div>

          {rooms.length ? (
            <ul className="mt-4 space-y-2">
              {rooms.map((r, i) => (
                <li key={i} className="grid grid-cols-[1fr_6rem_7rem_auto] items-start gap-2">
                  <div>
                    <input
                      aria-label={`Room ${i + 1} name`}
                      value={r.name}
                      onChange={(e) => update(i, { name: e.target.value })}
                      className={numberInput}
                    />
                    {errors[`rooms[${i}].name`] ? (
                      <p className="text-destructive mt-1 text-xs">{errors[`rooms[${i}].name`]}</p>
                    ) : null}
                  </div>
                  <div>
                    <input
                      aria-label={`Room ${i + 1} beds`}
                      type="number"
                      min={limits.minCapacity}
                      max={limits.maxCapacity}
                      value={r.capacity}
                      onChange={(e) => update(i, { capacity: Number(e.target.value) })}
                      className={numberInput}
                    />
                    {errors[`rooms[${i}].capacity`] ? (
                      <p className="text-destructive mt-1 text-xs">{errors[`rooms[${i}].capacity`]}</p>
                    ) : null}
                  </div>
                  <select
                    aria-label={`Room ${i + 1} gender`}
                    value={r.gender}
                    onChange={(e) => update(i, { gender: e.target.value as "Male" | "Female" })}
                    className={numberInput}
                  >
                    <option value="Male">Boys</option>
                    <option value="Female">Girls</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`Remove ${r.name}`}
                    onClick={() => setRooms((x) => x.filter((_, j) => j !== i))}
                    className="hover:bg-destructive/10 hover:text-destructive grid size-10 place-items-center rounded-xl"
                  >
                    <Trash2Icon className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground mt-4 text-sm">No rooms yet. Add some above.</p>
          )}
          {errors.rooms ? <p className="text-destructive mt-2 text-sm">{errors.rooms}</p> : null}
        </div>

        <aside className="space-y-5">
          <div className="border-border rounded-2xl border p-4 text-sm">
            <p className="text-eyebrow text-muted-foreground">Beds vs campers</p>
            <dl className="mt-3 space-y-2 tabular-nums">
              {(["Male", "Female"] as const).map((g) => {
                const people = g === "Male" ? overview.registrations.male : overview.registrations.female;
                const b = beds(g);
                return (
                  <div key={g} className="flex justify-between gap-3">
                    <dt>{g === "Male" ? "Boys" : "Girls"}</dt>
                    <dd className={cn(b < people && "text-destructive")}>
                      {b} beds · {people} campers
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
          <div className="border-border rounded-2xl border p-4 text-sm">
            <p className="text-eyebrow text-muted-foreground">Rule</p>
            <p className="mt-3 leading-relaxed">At least</p>
            <div className="mt-1 flex items-center gap-2">
              <input
                aria-label="Minimum older campers per room"
                type="number"
                min={0}
                max={10}
                value={rules.minOlderPerRoom}
                onChange={(e) => setRules({ ...rules, minOlderPerRoom: Math.max(0, Number(e.target.value)) })}
                className={cn(numberInput, "w-16")}
              />
              <span>{rules.minOlderPerRoom === 1 ? "camper" : "campers"} over</span>
              <input
                aria-label="Older than age"
                type="number"
                min={10}
                max={60}
                value={rules.olderThanAge}
                onChange={(e) => setRules({ ...rules, olderThanAge: Number(e.target.value) })}
                className={cn(numberInput, "w-16")}
              />
            </div>
            <p className="text-muted-foreground mt-1">in every room.</p>
            {errors["rules.minOlderPerRoom"] || errors["rules.olderThanAge"] ? (
              <p className="text-destructive mt-2 text-xs">
                {errors["rules.minOlderPerRoom"] ?? errors["rules.olderThanAge"]}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={allocate}
            disabled={busy || !rooms.length}
            className={cn(primaryButton, "h-12 w-full")}
          >
            {busy ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
            {plan ? "Allocate again" : "Allocate rooms"}
          </button>
        </aside>
      </div>

      {plan ? (
        <div data-print-area className="border-border mt-10 border-t pt-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl">{plan.title}</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                At least {plan.rules.minOlderPerRoom} over {plan.rules.olderThanAge} in each room ·{" "}
                {Object.entries(plan.summary)
                  .filter(([, s]) => s.people || s.rooms)
                  .map(([g, s]) => `${g}: ${s.people} campers, ${s.beds} beds`)
                  .join(" · ")}
              </p>
            </div>
            <DocActions onExcel={dl.run} busy={dl.busy} />
          </div>

          {plan.warnings.length ? (
            <ul className="mt-5 space-y-1 rounded-2xl bg-amber-500/10 px-5 py-4 text-sm">
              {plan.warnings.map((w) => (
                <li key={w} className="flex gap-2">
                  <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" /> {w}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {plan.rooms.map((room) => (
              <section key={room.name} className="border-border break-inside-avoid rounded-2xl border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{room.name}</h3>
                    <p className="text-muted-foreground text-xs">
                      {room.gender === "Male" ? "Boys" : "Girls"} · {room.occupants.length}/{room.capacity} beds
                      {room.free ? ` · ${room.free} free` : ""}
                    </p>
                  </div>
                  {room.meetsRules ? (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300">
                      <CheckIcon className="size-3" /> Rule met
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-800 dark:text-amber-300">
                      <AlertTriangleIcon className="size-3" /> No one over {plan.rules.olderThanAge}
                    </span>
                  )}
                </div>
                <ol className="mt-3 space-y-1 text-sm">
                  {room.occupants.map((o) => (
                    <li key={o.name + o.phone} className="flex justify-between gap-3">
                      <span>
                        {o.name}
                        {o.older ? (
                          <span className="text-ember ml-1 text-xs">over {plan.rules.olderThanAge}</span>
                        ) : null}
                      </span>
                      <span className="text-muted-foreground tabular-nums">{o.age ?? "—"}</span>
                    </li>
                  ))}
                  {!room.occupants.length ? <li className="text-muted-foreground">Empty</li> : null}
                </ol>
              </section>
            ))}
          </div>

          {plan.unplaced.length ? (
            <section className="mt-8">
              <h3 className="text-lg font-semibold">
                Not placed <span className="text-muted-foreground text-sm font-normal">{plan.unplaced.length}</span>
              </h3>
              <table className={cn(tableClass, "mt-3")}>
                <thead>
                  <tr>
                    {["Name", "Gender", "Age", "Phone", "Why"].map((h) => (
                      <th key={h} scope="col" className={th}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {plan.unplaced.map((u) => (
                    <tr key={u.name + u.phone}>
                      <td className={td}>{u.name}</td>
                      <td className={td}>{u.gender}</td>
                      <td className={cn(td, "tabular-nums")}>{u.age ?? "—"}</td>
                      <td className={cn(td, "tabular-nums")}>{u.phone || "—"}</td>
                      <td className={td}>{u.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Rooms() {
  const token = useAdminSession((s) => s.token)!;
  const year = Number(useSearchParams().get("year"));
  const overview = useLoad<CampDocsOverview | null>(
    () => (year ? getDocsOverview(token, year) : Promise.resolve(null)),
    [token, year]
  );

  return (
    <div className="mx-auto max-w-6xl">
      <div data-print-hide>
        <Link
          href={`/admin/registrations?year=${year}`}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeftIcon className="size-4" /> Registrations
        </Link>
        <p className="text-eyebrow text-muted-foreground mt-6">Camp {year}</p>
        <h1 className="mt-2 text-[clamp(3rem,7vw,6rem)] leading-[0.9] font-semibold tracking-[-0.05em]">
          Rooms<span className="text-ember">.</span>
        </h1>
      </div>
      <div className={cn(cardClass, "mt-8 p-6 md:p-8")}>
        {!year ? (
          <p className="text-muted-foreground">Pick a camp year from the Registrations page.</p>
        ) : overview.error ? (
          <Failed message={overview.error} retry={overview.retry} />
        ) : overview.data ? (
          <RoomsTab key={year} token={token} year={year} overview={overview.data} />
        ) : (
          <Loading what="room settings" />
        )}
      </div>
    </div>
  );
}

export default function RoomsPage() {
  return (
    <Suspense>
      <Rooms />
    </Suspense>
  );
}
