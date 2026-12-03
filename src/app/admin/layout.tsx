import AnimatedBackground from "@/app/(unauth)/camp-registration/_components/AnimatedBackground";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Exec — LIC Youth Fellowship",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AnimatedBackground />
      <div className="relative min-h-svh">{children}</div>
    </>
  );
}
