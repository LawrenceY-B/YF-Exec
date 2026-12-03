"use client";

import { cardClass, dangerButton, primaryButton, secondaryButton } from "@/components/admin/admin-ui";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ExecUser } from "@/models/admin";
import { changeUserRole, listUsers } from "@/services/api/admin.api";
import { useAdminSession } from "@/store/admin-session.store";
import { formatDistanceToNow } from "date-fns";
import { CheckIcon, LoaderCircleIcon, RotateCcwIcon, SearchIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

const ROLE_LABEL = { SUPER_ADMIN: "Super admin", ADMIN: "Admin", USER: "No access" } as const;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const newestFirst = (a: ExecUser, b: ExecUser) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "");

function UserRow({ user, children, isYou }: { user: ExecUser; children?: React.ReactNode; isYou: boolean }) {
  return (
    <li data-row className="flex flex-wrap items-center gap-4 py-4">
      <span className="bg-foreground/5 grid size-11 shrink-0 place-items-center rounded-full text-sm font-semibold">
        {initials(user.name) || "?"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {user.name}
          {isYou ? <span className="text-muted-foreground font-normal"> (you)</span> : null}
        </p>
        <p className="text-muted-foreground truncate text-sm">
          {user.email} · {user.phone}
          {user.createdAt ? ` · signed up ${formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })}` : ""}
        </p>
      </div>
      {children}
    </li>
  );
}

function Section({
  title,
  description,
  count,
  children,
}: {
  title: string;
  description?: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <div className="flex items-baseline gap-3">
        <h2 className="font-display text-3xl">{title}</h2>
        <span className="text-muted-foreground text-sm tabular-nums">{count}</span>
      </div>
      {description ? <p className="text-muted-foreground mt-1 text-sm">{description}</p> : null}
      {children}
    </section>
  );
}

export default function UsersPage() {
  const token = useAdminSession((s) => s.token)!;
  const me = useAdminSession((s) => s.user)!;
  const canManage = me.role === "SUPER_ADMIN";
  const root = useRef<HTMLDivElement>(null);

  const [users, setUsers] = useState<ExecUser[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ExecUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    listUsers(token)
      .then((u) => !cancelled && setUsers(u))
      .catch((err) => !cancelled && setLoadError(err instanceof Error ? err.message : "Couldn't load users"));
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey]);

  const reload = () => {
    setLoadError(null);
    setReloadKey((k) => k + 1);
  };

  useGSAP(
    () => {
      if (!users || prefersReducedMotion()) return;
      gsap.from("[data-row]", { y: 20, autoAlpha: 0, duration: 0.8, stagger: 0.04, ease: EASE_OUT });
    },
    { scope: root, dependencies: [users === null] }
  );

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (users ?? []).filter(
      (u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.phone.includes(q)
    );
    return {
      pending: list.filter((u) => u.role === "USER" && u.isVerified).sort(newestFirst),
      team: list
        .filter((u) => u.role !== "USER")
        .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === "SUPER_ADMIN" ? -1 : 1)),
      unverified: list.filter((u) => u.role === "USER" && !u.isVerified).sort(newestFirst),
    };
  }, [users, query]);

  const setRole = async (user: ExecUser, role: "ADMIN" | "USER") => {
    setBusyId(user.user_id);
    try {
      await changeUserRole(token, user.user_id, role);
      toast.success(role === "ADMIN" ? `${user.name} now has exec access` : `${user.name} no longer has exec access`);
      setRemoving(null);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "That didn't work");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div ref={root} className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-eyebrow text-muted-foreground">Exec team</p>
          <h1 className="mt-2 text-[clamp(3rem,7vw,6rem)] leading-[0.9] font-semibold tracking-[-0.05em]">
            Users<span className="text-ember">.</span>
          </h1>
        </div>
        <label className="border-border bg-background/50 flex h-11 w-full max-w-xs items-center gap-2 rounded-full border px-4 backdrop-blur">
          <SearchIcon className="text-muted-foreground size-4" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email or phone"
            aria-label="Search users"
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>
      </div>

      {!canManage ? (
        <p className="bg-foreground/5 mt-8 rounded-2xl px-5 py-4 text-sm">
          Only a super admin can approve new execs or remove access.
        </p>
      ) : null}

      {loadError ? (
        <div className={cn(cardClass, "mt-10 flex flex-col items-start gap-4 p-8")}>
          <p className="text-destructive">{loadError}</p>
          <button type="button" onClick={reload} className={secondaryButton}>
            <RotateCcwIcon className="size-3.5" /> Try again
          </button>
        </div>
      ) : !users ? (
        <p role="status" className="text-muted-foreground mt-10 flex items-center gap-2 text-sm">
          <LoaderCircleIcon className="size-4 animate-spin" /> Loading users…
        </p>
      ) : (
        <>
          <Section
            title="Waiting for approval"
            description="These people verified their email and are asking for exec access."
            count={groups.pending.length}
          >
            {groups.pending.length ? (
              <ul className="divide-border border-border mt-4 divide-y border-y">
                {groups.pending.map((u) => (
                  <UserRow key={u.user_id} user={u} isYou={u.user_id === me.userId}>
                    {canManage ? (
                      <button
                        type="button"
                        disabled={busyId === u.user_id}
                        onClick={() => setRole(u, "ADMIN")}
                        className={cn(primaryButton, "h-10")}
                      >
                        {busyId === u.user_id ? (
                          <LoaderCircleIcon className="size-4 animate-spin" />
                        ) : (
                          <CheckIcon className="size-4" />
                        )}
                        Approve
                      </button>
                    ) : null}
                  </UserRow>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground mt-4 text-sm">No one is waiting right now.</p>
            )}
          </Section>

          <Section title="Exec team" count={groups.team.length}>
            <ul className="divide-border border-border mt-4 divide-y border-y">
              {groups.team.map((u) => {
                const isYou = u.user_id === me.userId;
                return (
                  <UserRow key={u.user_id} user={u} isYou={isYou}>
                    <span
                      className={cn(
                        "text-eyebrow rounded-full px-2.5 py-1",
                        u.role === "SUPER_ADMIN" ? "bg-ember/15 text-ember" : "bg-foreground/5"
                      )}
                    >
                      {ROLE_LABEL[u.role]}
                    </span>
                    {canManage && u.role === "ADMIN" && !isYou ? (
                      <button type="button" onClick={() => setRemoving(u)} className={dangerButton}>
                        Remove access
                      </button>
                    ) : null}
                  </UserRow>
                );
              })}
            </ul>
          </Section>

          {groups.unverified.length ? (
            <Section
              title="Not verified yet"
              description="They signed up but haven't clicked the link in their email. They'll move to the approval list once they do."
              count={groups.unverified.length}
            >
              <ul className="divide-border border-border mt-4 divide-y border-y opacity-70">
                {groups.unverified.map((u) => (
                  <UserRow key={u.user_id} user={u} isYou={u.user_id === me.userId} />
                ))}
              </ul>
            </Section>
          ) : null}
        </>
      )}

      <AlertDialog open={!!removing} onOpenChange={(open) => !open && !busyId && setRemoving(null)}>
        <AlertDialogContent className="rounded-[1.75rem]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-3xl font-normal">
              Remove {removing?.name}&apos;s access?
            </AlertDialogTitle>
            <AlertDialogDescription>
              They won&apos;t be able to sign in to the exec area any more. Their account stays, so you can approve them
              again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full" disabled={!!busyId}>
              Cancel
            </AlertDialogCancel>
            <button
              type="button"
              disabled={!!busyId}
              onClick={() => removing && setRole(removing, "USER")}
              className={cn(primaryButton, "bg-destructive text-white")}
            >
              {busyId ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
              Remove access
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
