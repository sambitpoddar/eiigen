"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { FEED_TABS, FEED_TAB_LABEL, type FeedTab } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function FeedTabs({ active }: { active: FeedTab }) {
  const router = useRouter();
  // Prefetch each tab's API endpoint on hover for snappy switches.
  const onHover = (t: FeedTab) => {
    fetch(`/api/feed?tab=${t}&limit=12`, { cache: "force-cache" }).catch(() => {});
    router.prefetch(`/feed?tab=${t}`);
  };
  return (
    <div className="sticky top-[56px] z-10 -mx-3 mb-4 border-b border-border/60 bg-background/95 px-3 backdrop-blur sm:-mx-4 sm:px-4 lg:top-0">
      <nav className="-mb-px flex gap-1 overflow-x-auto scrollbar-none">
        {FEED_TABS.map((t) => (
          <Link
            key={t}
            href={`/feed?tab=${t}`}
            scroll={false}
            onMouseEnter={() => onHover(t)}
            onFocus={() => onHover(t)}
            className={cn(
              "px-3 py-3 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap",
              active === t
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {FEED_TAB_LABEL[t]}
          </Link>
        ))}
      </nav>
    </div>
  );
}
