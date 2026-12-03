import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Form preview",
  robots: { index: false, follow: false },
};

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <div className="relative min-h-svh">{children}</div>;
}
