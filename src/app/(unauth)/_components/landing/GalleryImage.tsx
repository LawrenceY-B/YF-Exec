import { GalleryItem } from "@/content/landing";
import { cn } from "@/lib/utils";
import Image from "next/image";

export function GalleryImage({ item, className, sizes }: { item: GalleryItem; className?: string; sizes: string }) {
  if (item.src) {
    return (
      <div className={cn("relative overflow-hidden", className)}>
        <Image src={item.src} alt={item.alt ?? item.title} fill sizes={sizes} className="object-cover" />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`${item.title} (photo coming soon)`}
      className={cn("relative overflow-hidden", className)}
      style={{
        background: `radial-gradient(120% 90% at 20% 15%, oklch(0.86 0.09 ${item.hue}) 0%, oklch(0.62 0.15 ${item.hue}) 45%, oklch(0.3 0.08 ${item.hue + 20}) 100%)`,
      }}
    >
      <div className="grain absolute inset-0 opacity-30" />
      <span className="font-display absolute bottom-4 left-5 text-3xl text-white/90 italic">{item.tag}</span>
    </div>
  );
}
