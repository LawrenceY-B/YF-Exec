import { cn } from "@/lib/utils";

/**
 * Splits text into per-character spans (inside an overflow mask) for GSAP reveals.
 * Screen readers get the plain text once.
 */
export function SplitChars({
  text,
  className,
  charClassName,
}: {
  text: string;
  className?: string;
  charClassName?: string;
}) {
  return (
    <span className={cn("inline-block overflow-hidden pb-[0.08em] align-bottom", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-block">
        {Array.from(text).map((char, i) => (
          <span key={i} data-char className={cn("inline-block will-change-transform", charClassName)}>
            {char === " " ? " " : char}
          </span>
        ))}
      </span>
    </span>
  );
}
