import { Fragment } from "react";

const URL_PATTERN = /(https?:\/\/[^\s]+)/g;

/** Plain text with its web addresses made clickable. Line breaks are kept by the caller's whitespace-pre-line. */
export function LinkedText({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_PATTERN).map((part, i) =>
        i % 2 === 1 ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ember break-all underline underline-offset-4"
          >
            {part}
          </a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </>
  );
}
