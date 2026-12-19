import { cn } from "@/lib/utils";
import { Fragment } from "react";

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
    <span
      className={cn(
        "-mr-[0.12em] inline-block max-w-full overflow-hidden pr-[0.12em] pb-[0.08em] align-bottom",
        className
      )}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, w, words) => (
          <Fragment key={w}>
            <span className="inline-block whitespace-nowrap">
              {Array.from(word).map((char, i) => (
                <span key={i} data-char className={cn("inline-block will-change-transform", charClassName)}>
                  {char}
                </span>
              ))}
            </span>
            {w < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </span>
  );
}
