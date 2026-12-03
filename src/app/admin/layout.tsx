import AnimatedBackground from "@/app/(unauth)/camp-registration/_components/AnimatedBackground";
import { MonitorSmartphoneIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Staff — LIC Youth Fellowship",
  robots: { index: false, follow: false },
};

function ScreenTooSmall() {
  return (
    <div role="alert" className="staff-gate min-h-svh flex-col px-5 pt-6 pb-10">
      <span className="flex items-center gap-3">
        <Image src="/images/logo.png" alt="" width={32} height={32} />
        <span className="text-eyebrow">LIC Youth Fellowship</span>
      </span>

      <div className="flex flex-1 flex-col justify-center">
        <span className="border-ember text-ember grid size-14 place-items-center rounded-full border">
          <MonitorSmartphoneIcon className="size-6" />
        </span>
        <p className="text-eyebrow text-muted-foreground mt-8">Staff area</p>
        <h1 className="mt-3 text-[clamp(2.75rem,13vw,4rem)] leading-[0.9] font-semibold tracking-[-0.04em]">
          Needs a bigger <span className="font-display text-ember font-normal italic">screen.</span>
        </h1>
        <p className="text-muted-foreground mt-5 max-w-sm leading-relaxed">
          The staff tools are built for tablets and computers. Open this page on a tablet, laptop or desktop to manage
          forms.
        </p>
        <Link
          href="/camp-registration"
          className="bg-foreground text-background focus-visible:ring-ember/40 mt-10 inline-flex h-12 w-fit items-center rounded-full px-6 text-sm font-medium focus-visible:ring-4 focus-visible:outline-none"
        >
          Go to camp registration
        </Link>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AnimatedBackground />
      <ScreenTooSmall />
      <div className="staff-content relative min-h-svh">{children}</div>
    </>
  );
}
