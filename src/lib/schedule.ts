import { FormSummary, RegistrationState } from "@/models/admin";
import { format, isValid, parseISO } from "date-fns";

export const formatWhen = (iso: string) => format(parseISO(iso), "d MMM yyyy, h:mm a");
export const formatDay = (iso: string) => format(parseISO(iso), "d MMMM yyyy");

/** "1 – 4 January 2027", "30 December 2026 – 2 January 2027", or one day. Inputs are YYYY-MM-DD. */
export function formatCampDates(start?: string | null, end?: string | null) {
  if (!start) return null;
  const a = parseISO(start);
  const b = end ? parseISO(end) : a;
  if (format(a, "yyyy-MM-dd") === format(b, "yyyy-MM-dd")) return format(a, "d MMMM yyyy");
  if (format(a, "yyyy-MM") === format(b, "yyyy-MM")) return `${format(a, "d")} – ${format(b, "d MMMM yyyy")}`;
  if (format(a, "yyyy") === format(b, "yyyy")) return `${format(a, "d MMMM")} – ${format(b, "d MMMM yyyy")}`;
  return `${format(a, "d MMMM yyyy")} – ${format(b, "d MMMM yyyy")}`;
}

/** <input type="datetime-local"> works in local time without a zone. */
export const toLocalInput = (iso: string | null) => (iso ? format(parseISO(iso), "yyyy-MM-dd'T'HH:mm") : "");
export const fromLocalInput = (value: string) => {
  const date = new Date(value);
  return isValid(date) ? date.toISOString() : null;
};

export const STATE_LABEL: Record<RegistrationState, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  open: "Open",
  ended: "Ended",
  closed: "Closed",
};

export const STATE_STYLE: Record<RegistrationState, string> = {
  open: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  scheduled: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  draft: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  ended: "bg-foreground/10 text-muted-foreground",
  closed: "bg-foreground/10 text-muted-foreground",
};

/** One line for the dashboard, e.g. "Closes 20 Dec 2026, 11:59 PM". */
export function scheduleSummary(
  form: Pick<FormSummary, "opensAt" | "closesAt" | "registrationState"> &
    Partial<Pick<FormSummary, "eventStartsOn" | "eventEndsOn">>
) {
  const registration = registrationSummary(form);
  const camp = formatCampDates(form.eventStartsOn, form.eventEndsOn);
  return [registration, camp ? `Camp ${camp}` : null].filter(Boolean).join(" · ") || null;
}

function registrationSummary(form: Pick<FormSummary, "opensAt" | "closesAt" | "registrationState">) {
  const { opensAt, closesAt, registrationState: state } = form;
  if (state === "ended" && closesAt) return `Ended ${formatWhen(closesAt)}`;
  if (state === "scheduled" && opensAt)
    return `Opens ${formatWhen(opensAt)}${closesAt ? ` · closes ${formatWhen(closesAt)}` : ""}`;
  const parts = [
    opensAt && state === "draft" ? `Opens ${formatWhen(opensAt)}` : null,
    closesAt ? `Closes ${formatWhen(closesAt)}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

export const timeZoneName = () =>
  new Intl.DateTimeFormat(undefined, { timeZoneName: "short" })
    .formatToParts(new Date())
    .find((p) => p.type === "timeZoneName")?.value ?? "local time";
