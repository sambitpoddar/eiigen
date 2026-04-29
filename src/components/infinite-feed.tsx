"use client";

import * as React from "react";
import { ClaimCard } from "@/components/claim/claim-card";
import { FeedCardSkeleton } from "@/components/skeleton/feed-card-skeleton";
import type { ClaimWithAuthor, FeedPage } from "@/lib/types";
import type { FeedTab } from "@/lib/constants";
import { Loader2 } from "lucide-react";

type Props = {
  initial: FeedPage;
  tab: FeedTab;
  category?: string;
};

export function InfiniteFeed({ initial, tab, category }: Props) {
  const [items, setItems] = React.useState<ClaimWithAuthor[]>(initial.items);
  const [cursor, setCursor] = React.useState<string | null>(initial.next_cursor);
  const [loading, setLoading] = React.useState(false);
  const [done, setDone] = React.useState(initial.next_cursor == null);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const prefetchRef = React.useRef<FeedPage | null>(null);
  const seenIds = React.useRef(new Set(initial.items.map((c) => c.id)));

  // Reset when tab/category changes (parent passes new initial)
  React.useEffect(() => {
    setItems(initial.items);
    setCursor(initial.next_cursor);
    setDone(initial.next_cursor == null);
    prefetchRef.current = null;
    seenIds.current = new Set(initial.items.map((c) => c.id));
  }, [initial, tab, category]);

  const fetchPage = React.useCallback(
    async (cur: string): Promise<FeedPage | null> => {
      const params = new URLSearchParams({ tab, cursor: cur });
      if (category) params.set("category", category);
      const res = await fetch(`/api/feed?${params}`, { cache: "no-store" });
      if (!res.ok) return null;
      return (await res.json()) as FeedPage;
    },
    [tab, category],
  );

  const append = React.useCallback((page: FeedPage) => {
    setItems((prev) => {
      const fresh = page.items.filter((c) => !seenIds.current.has(c.id));
      fresh.forEach((c) => seenIds.current.add(c.id));
      return [...prev, ...fresh];
    });
    setCursor(page.next_cursor);
    if (!page.next_cursor) setDone(true);
  }, []);

  const loadMore = React.useCallback(async () => {
    if (loading || done || !cursor) return;
    setLoading(true);
    try {
      // Use prefetched page if available.
      if (prefetchRef.current) {
        const page = prefetchRef.current;
        prefetchRef.current = null;
        append(page);
      } else {
        const page = await fetchPage(cursor);
        if (page) append(page);
      }
    } finally {
      setLoading(false);
    }
  }, [append, cursor, done, fetchPage, loading]);

  // Observe sentinel for "load more" trigger.
  React.useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) loadMore();
        }
      },
      { rootMargin: "600px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [loadMore]);

  // Prefetch the page after the current cursor when user is past 60% of the feed.
  React.useEffect(() => {
    if (!cursor || done || prefetchRef.current) return;
    const onScroll = () => {
      const total = document.documentElement.scrollHeight;
      const progress =
        (window.scrollY + window.innerHeight) / Math.max(1, total);
      if (progress > 0.6 && !prefetchRef.current) {
        fetchPage(cursor).then((page) => {
          if (page) prefetchRef.current = page;
        });
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [cursor, done, fetchPage]);

  return (
    <div>
      <div className="space-y-3">
        {items.map((c, i) => (
          <ClaimCard key={c.id} claim={c} priority={i < 3} />
        ))}
      </div>
      {!done && (
        <div ref={sentinelRef} className="mt-4 space-y-3">
          {loading ? (
            <>
              <FeedCardSkeleton />
              <FeedCardSkeleton />
            </>
          ) : (
            <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
              <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
              Loading more receipts…
            </div>
          )}
        </div>
      )}
      {done && items.length > 6 && (
        <div className="mt-6 text-center text-xs text-muted-foreground">
          You&apos;re all caught up.
        </div>
      )}
    </div>
  );
}
