"use client";

import { OPEN_GUIDE_EVENT } from "@/components/admin/onboarding-tour";
import { TabletOnly } from "@/components/admin/tablet-only";
import { ThemeToggle } from "@/components/site-header";
import { isStaff, useAdminSession } from "@/store/admin-session.store";
import { guardedLeave } from "@/store/leave-guard.store";
import { CircleHelpIcon, LogOutIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

const ROLE_LABEL = { SUPER_ADMIN: "Super admin", ADMIN: "Admin", USER: "Member" } as const;

function StaffShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { hydrated, user, isValid, signOut } = useAdminSession();
  const allowed = hydrated && isValid() && isStaff(user?.role);

  useEffect(() => {
    if (!hydrated) return;
    if (!isValid()) {
      if (user) signOut(true);
      router.replace("/admin/sign-in");
    } else if (!isStaff(user?.role)) {
      router.replace("/admin/sign-in?denied=1");
    }
  }, [hydrated, user, isValid, signOut, router]);

  if (!allowed || !user) {
    return (
      <div role="status" className="text-eyebrow text-muted-foreground grid min-h-svh place-items-center">
        Checking your session…
      </div>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 px-5 pt-5 md:px-10">
        <div className="border-border bg-background/60 flex items-center justify-between gap-4 rounded-full border py-1.5 pr-1.5 pl-1.5 backdrop-blur-xl">
          <Link href="/admin" className="flex items-center gap-3 rounded-full pr-3">
            <Image src="/images/logo.png" alt="" width={32} height={32} />
            <span className="text-eyebrow">YF Exec</span>
          </Link>

          <nav aria-label="Exec" className="hidden items-center gap-1 text-sm sm:flex">
            {[
              { href: "/admin", label: "Forms", active: pathname === "/admin" || pathname.startsWith("/admin/forms") },
              {
                href: "/admin/registrations",
                label: "Registrations",
                active: pathname.startsWith("/admin/registrations"),
              },
              { href: "/admin/users", label: "Users", active: pathname.startsWith("/admin/users") },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={
                  item.active
                    ? "bg-foreground text-background rounded-full px-4 py-1.5 font-medium"
                    : "text-muted-foreground hover:text-foreground rounded-full px-4 py-1.5 transition-colors"
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden text-right leading-tight md:block">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-eyebrow text-ember">{ROLE_LABEL[user.role]}</p>
            </div>
            <button
              type="button"
              data-tour="guide"
              onClick={() => window.dispatchEvent(new Event(OPEN_GUIDE_EVENT))}
              className="border-border hover:bg-foreground hover:text-background focus-visible:ring-ring flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none"
            >
              <CircleHelpIcon className="size-4" /> Guide
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={() =>
                guardedLeave(() => {
                  signOut();
                  router.replace("/admin/sign-in");
                })
              }
              aria-label="Sign out"
              className="border-border hover:bg-foreground hover:text-background focus-visible:ring-ring grid size-10 place-items-center rounded-full border transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none"
            >
              <LogOutIcon className="size-4" />
            </button>
          </div>
        </div>
      </header>
      <main className="px-5 pt-12 pb-24 md:px-10 md:pt-16">{children}</main>
    </>
  );
}

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <TabletOnly>
      <StaffShell>{children}</StaffShell>
    </TabletOnly>
  );
}
