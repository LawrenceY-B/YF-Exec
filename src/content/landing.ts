/**
 * Landing page content.
 *
 * Gallery: put photos in public/images/gallery/ and set `src`, e.g. "/images/gallery/camp-2025.jpg".
 * Entries without `src` show a placeholder tile.
 *
 * Events: the camp appears automatically while a registration form is published.
 * Add other events here; past ones are hidden automatically.
 */

export type GalleryItem = {
  title: string;
  tag: string;
  year: string;
  src?: string;
  alt?: string;
  /** Placeholder tint (hue 0–360) used until a photo is added. */
  hue: number;
};

export const gallery: GalleryItem[] = [
  { title: "Youth Camp", tag: "Camp", year: "2026", hue: 28, alt: "Campers gathered together at Youth Camp" },
  { title: "Worship nights", tag: "Worship", year: "2025", hue: 12, alt: "Young people worshipping together" },
  { title: "Bible study", tag: "Word", year: "2025", hue: 210, alt: "A small group studying the Bible" },
  { title: "Outreach", tag: "Service", year: "2025", hue: 150, alt: "The fellowship serving in the community" },
  { title: "Game day", tag: "Fellowship", year: "2025", hue: 45, alt: "Friends playing games at fellowship" },
  { title: "Care cells", tag: "Community", year: "2024", hue: 330, alt: "A care cell meeting in a home" },
];

export type UpcomingEvent = {
  title: string;
  /** ISO date, used for sorting and hiding past events. */
  date: string;
  /** Shown instead of the formatted date when set, e.g. "Every Sunday". */
  when?: string;
  place?: string;
  description?: string;
  href?: string;
  cta?: string;
};

export const events: UpcomingEvent[] = [];
