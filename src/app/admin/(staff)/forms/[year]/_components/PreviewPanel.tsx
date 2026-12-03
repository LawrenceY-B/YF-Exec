"use client";

import { PREVIEW_MESSAGE, PREVIEW_READY } from "@/lib/form-preview";
import { cn } from "@/lib/utils";
import { CampForm } from "@/models/camp-form";
import { MonitorIcon, RotateCcwIcon, SmartphoneIcon, TabletIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const DEVICES = [
  { id: "phone", label: "Phone", width: 390, Icon: SmartphoneIcon },
  { id: "tablet", label: "Tablet", width: 820, Icon: TabletIcon },
  { id: "desktop", label: "Desktop", width: 1280, Icon: MonitorIcon },
] as const;

const send = (frame: HTMLIFrameElement | null, data: CampForm) =>
  frame?.contentWindow?.postMessage({ type: PREVIEW_MESSAGE, form: data }, window.location.origin);

export function PreviewPanel({ form, onClose }: { form: CampForm; onClose: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [device, setDevice] = useState<(typeof DEVICES)[number]["id"]>("desktop");
  const [frameKey, setFrameKey] = useState(0);
  const latest = useRef(form);
  const width = DEVICES.find((d) => d.id === device)!.width;

  useEffect(() => {
    latest.current = form;
    send(frame.current, form);
  }, [form]);

  useEffect(() => {
    const onReady = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === PREVIEW_READY) send(frame.current, latest.current);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("message", onReady);
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("message", onReady);
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Form preview"
      data-lenis-prevent
      className="bg-background/85 fixed inset-0 z-50 flex flex-col backdrop-blur-xl"
    >
      <div className="border-border flex items-center justify-between gap-4 border-b px-5 py-3">
        <div>
          <p className="text-sm font-medium">Preview</p>
          <p className="text-muted-foreground text-xs">
            Shows your latest edits, including unsaved ones. Nothing is submitted.
          </p>
        </div>
        <div role="radiogroup" aria-label="Screen size" className="bg-foreground/5 flex gap-1 rounded-full p-1">
          {DEVICES.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={device === id}
              onClick={() => setDevice(id)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                device === id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFrameKey((k) => k + 1)}
            aria-label="Restart preview"
            title="Restart preview (clears answers)"
            className="hover:bg-foreground hover:text-background grid size-9 place-items-center rounded-full transition-colors"
          >
            <RotateCcwIcon className="size-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="hover:bg-foreground hover:text-background grid size-9 place-items-center rounded-full transition-colors"
          >
            <XIcon className="size-4" />
          </button>
        </div>
      </div>
      <div className="flex flex-1 justify-center overflow-auto p-4 md:p-6">
        <iframe
          key={frameKey}
          ref={frame}
          src="/preview/form"
          title="Registration form preview"
          style={{ width, maxWidth: "100%" }}
          className="border-border bg-background h-full shrink-0 rounded-2xl border shadow-2xl transition-[width] duration-500 ease-[cubic-bezier(0.19,1,0.22,1)]"
        />
      </div>
    </div>
  );
}
