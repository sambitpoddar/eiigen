import { cn } from "@/lib/utils";

export function Wordmark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl" | "hero";
}) {
  const sizes = {
    sm: "text-base",
    md: "text-xl",
    lg: "text-3xl",
    xl: "text-5xl",
    hero: "text-6xl md:text-8xl",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-baseline tracking-tight",
        sizes[size],
        className,
      )}
    >
      <span className="font-serif italic font-normal">ei</span>
      <span className="font-sans font-bold lowercase">ign</span>
    </span>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background",
        className,
      )}
      aria-hidden
    >
      <span className="text-base font-serif italic">e</span>
    </span>
  );
}
