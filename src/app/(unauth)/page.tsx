import { Marquee } from "@/components/motion/marquee";
import type { Metadata } from "next";
// Hidden until there are photos and more than one event to show:
// import { Gallery } from "./_components/landing/Gallery";
import { LandingHero } from "./_components/landing/LandingHero";
// import { UpcomingEvents } from "./_components/landing/UpcomingEvents";
import { Welcome } from "./_components/landing/Welcome";

export const metadata: Metadata = {
  title: "LIC Youth Fellowship",
  description:
    "The youth fellowship of Legon Interdenominational Church: camp, worship, friendship and growing in faith together.",
};

export default function LandingPage() {
  return (
    <>
      <LandingHero />
      <Marquee items={["Welcome home", "Faith", "LIC Youth Fellowship", "Come as you are"]} />
      {/* <UpcomingEvents /> */}
      {/* <Gallery /> */}
      <Welcome />
    </>
  );
}
