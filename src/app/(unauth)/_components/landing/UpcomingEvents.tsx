"use client";

import { events, UpcomingEvent } from "@/content/landing";
import { EASE_OUT, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { formatCampDates } from "@/lib/schedule";
import { CampForm } from "@/models/camp-form";
import getQuestions from "@/services/api/camp.api";
import { format, isAfter, parseISO, startOfToday } from "date-fns";
import { ArrowUpRightIcon, MapPinIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type CampState = { status: "loading" } | { status: "open"; form: CampForm } | { status: "closed" };

function EventRow({ event }: { event: UpcomingEvent }) {
  const date = parseISO(event.date);
  const body = (
    <>
      <div className="flex flex-col leading-none">
        <span className="text-5xl font-semibold tracking-[-0.04em] tabular-nums md:text-6xl">{format(date, "dd")}</span>
        <span className="text-eyebrow text-muted-foreground mt-2">{format(date, "MMM yyyy")}</span>
      </div>
      <div className="min-w-0">
        <p className="font-display text-3xl leading-tight md:text-4xl">{event.title}</p>
        <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {event.when ? <span>{event.when}</span> : null}
          {event.place ? (
            <span className="inline-flex items-center gap-1">
              <MapPinIcon className="size-3.5" /> {event.place}
            </span>
          ) : null}
        </p>
        {event.description ? <p className="text-muted-foreground mt-2 max-w-xl text-sm">{event.description}</p> : null}
      </div>
      {event.href ? (
        <span className="text-ember inline-flex items-center gap-1 text-sm font-medium">
          {event.cta ?? "Details"}
          <ArrowUpRightIcon className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      ) : null}
    </>
  );
  const rowClass = "group grid grid-cols-[5.5rem_1fr] items-center gap-6 py-8 md:grid-cols-[8rem_1fr_auto] md:gap-10";
  return (
    <li data-reveal className="border-border border-b">
      {event.href ? (
        <Link href={event.href} className={rowClass}>
          {body}
        </Link>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </li>
  );
}

export function UpcomingEvents() {
  const root = useRef<HTMLElement>(null);
  const [camp, setCamp] = useState<CampState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    getQuestions()
      .then((res) => !cancelled && setCamp({ status: "open", form: res.data }))
      .catch(() => !cancelled && setCamp({ status: "closed" }));
    return () => {
      cancelled = true;
    };
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) =>
        gsap.from(el, {
          y: 40,
          autoAlpha: 0,
          duration: 1,
          ease: EASE_OUT,
          scrollTrigger: { trigger: el, start: "top 88%" },
        })
      );
    },
    { scope: root, dependencies: [camp.status] }
  );

  const upcoming = events
    .filter((e) => isAfter(parseISO(e.date), startOfToday()) || e.date === format(new Date(), "yyyy-MM-dd"))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section id="events" ref={root} aria-labelledby="events-title" className="scroll-mt-8 px-5 py-24 md:px-10 md:py-36">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-eyebrow text-muted-foreground">What&apos;s on</p>
          <h2
            id="events-title"
            className="mt-3 text-[clamp(3rem,8vw,7rem)] leading-[0.9] font-semibold tracking-[-0.05em]"
          >
            Upcoming <span className="font-display text-ember font-normal italic">events</span>
          </h2>
        </div>
      </div>

      {camp.status === "open" ? (
        <Link
          href="/camp-registration"
          data-reveal
          className="group bg-foreground text-background relative mt-14 grid gap-8 overflow-hidden rounded-[2rem] p-8 md:grid-cols-12 md:items-end md:p-12"
        >
          <span
            aria-hidden
            className="bg-ember absolute -top-1/2 -right-1/4 size-[36rem] rounded-full opacity-40 blur-[120px] transition-opacity duration-700 group-hover:opacity-70"
          />
          <div className="relative md:col-span-7">
            <span className="text-eyebrow inline-flex items-center gap-2">
              <span className="relative flex size-2">
                <span className="bg-ember absolute inline-flex size-full animate-ping rounded-full opacity-70" />
                <span className="bg-ember relative inline-flex size-2 rounded-full" />
              </span>
              Registration open
            </span>
            <p className="mt-6 text-[clamp(3rem,7vw,6.5rem)] leading-[0.9] font-semibold tracking-[-0.05em]">
              Youth Camp{" "}
              <span className="font-display text-ember font-normal italic">’{String(camp.form.year).slice(-2)}</span>
            </p>
            {formatCampDates(camp.form.eventStartsOn, camp.form.eventEndsOn) ? (
              <p className="font-display mt-3 text-2xl italic opacity-80">
                {formatCampDates(camp.form.eventStartsOn, camp.form.eventEndsOn)}
              </p>
            ) : null}
            <p className="mt-4 max-w-md opacity-70">
              A few days away together for worship, teaching, friendship and fun. Register now to save your spot.
            </p>
          </div>
          <div className="relative flex md:col-span-5 md:justify-end">
            <span className="bg-background text-foreground inline-flex h-14 items-center gap-3 rounded-full pr-2 pl-7 font-medium">
              Register now
              <span className="bg-foreground text-background grid size-10 place-items-center rounded-full">
                <ArrowUpRightIcon className="size-4 transition-transform duration-500 group-hover:rotate-45" />
              </span>
            </span>
          </div>
        </Link>
      ) : null}

      {upcoming.length ? (
        <ul className="border-border mt-10 border-t">
          {upcoming.map((e) => (
            <EventRow key={e.title + e.date} event={e} />
          ))}
        </ul>
      ) : camp.status === "closed" ? (
        <p data-reveal className="text-muted-foreground mt-12 max-w-lg text-lg leading-relaxed">
          Nothing is scheduled just yet. Camp registration and new events will appear here as soon as they&apos;re
          announced.
        </p>
      ) : null}
    </section>
  );
}
