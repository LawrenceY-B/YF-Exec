"use client";

import { useLenis } from "lenis/react";
import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // false during SSR and hydration, true afterwards: avoids a theme icon mismatch.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="border-border bg-background/40 hover:bg-foreground hover:text-background focus-visible:ring-ring grid size-10 place-items-center rounded-full border backdrop-blur-md transition-colors duration-300 focus-visible:ring-2 focus-visible:outline-none"
    >
      {mounted ? isDark ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" /> : null}
    </button>
  );
}

function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY.current;
      if (Math.abs(delta) < 6) return;
      setHidden(delta > 0 && y > 120);
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}

export function SiteHeader() {
  const hidden = useHideOnScroll();
  const pathname = usePathname();
  const lenis = useLenis();
  const goToForm = (e: React.MouseEvent) => {
    const form = document.getElementById("register");
    if (pathname !== "/camp-registration" || !form) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(form, { offset: -24, duration: 1.4 });
    else form.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 px-5 pt-5 transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] md:px-10 ${hidden ? "-translate-y-[150%]" : "translate-y-0"}`}
    >
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="border-border bg-background/40 flex items-center gap-3 rounded-full border py-1.5 pr-4 pl-1.5 backdrop-blur-md"
        >
          <Image src="/images/logo.png" alt="" width={32} height={32} />
          <span className="text-eyebrow">LIC Youth Fellowship</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/camp-registration"
            onClick={goToForm}
            className="border-border bg-background/40 hover:bg-foreground hover:text-background hidden h-10 items-center rounded-full border px-4 text-sm font-medium backdrop-blur-md transition-colors duration-300 sm:inline-flex"
          >
            Register for camp
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
