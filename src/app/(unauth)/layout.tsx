import { SiteHeader } from "@/components/site-header";
import AnimatedBackground from "./camp-registration/_components/AnimatedBackground";

export default function Layout(props: { children: React.ReactNode }) {
  return (
    <>
      <AnimatedBackground />
      <SiteHeader />
      <main className="relative flex min-h-svh flex-col">{props.children}</main>
    </>
  );
}
