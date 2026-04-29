import Link from "next/link";
import { Sparkles } from "lucide-react";
import type { DailyPrompt } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";

export function DailyPromptCard({ prompt }: { prompt: DailyPrompt }) {
  const cat = CATEGORIES.find((c) => c.id === prompt.category);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-accent/30 via-card to-card p-5">
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-foreground/5 blur-3xl" />
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5" />
        Today&apos;s call
        {cat ? <span className="ml-1">· {cat.emoji} {cat.label}</span> : null}
      </div>
      <p className="mt-2 font-heading text-lg leading-snug text-balance">
        {prompt.body}
      </p>
      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Link
          href={`/new?prompt=${encodeURIComponent(prompt.body)}&category=${prompt.category}`}
          className="inline-flex items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background transition-colors hover:bg-foreground/90"
        >
          Make today&apos;s call
        </Link>
        <span>Top responses get featured.</span>
      </div>
    </div>
  );
}
