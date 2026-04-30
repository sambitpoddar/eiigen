"use client";

import * as React from "react";
import Link from "next/link";
import { Search as SearchIcon, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ClaimCard } from "@/components/claim/claim-card";
import { FeedCardSkeleton } from "@/components/skeleton/feed-card-skeleton";
import { useDebouncedValue } from "@/lib/hooks/useDebounce";
import { initials } from "@/lib/utils";
import type { ClaimWithAuthor, Profile } from "@/lib/types";

type Result = { claims: ClaimWithAuthor[]; profiles: Profile[] };

export function LiveSearch({ initialQ = "" }: { initialQ?: string }) {
  const [q, setQ] = React.useState(initialQ);
  const debounced = useDebouncedValue(q, 180);
  const [data, setData] = React.useState<Result | null>(null);
  const [loading, setLoading] = React.useState(false);
  const cache = React.useRef(new Map<string, Result>());

  React.useEffect(() => {
    const term = debounced.trim();
    if (!term) {
      setData(null);
      setLoading(false);
      return;
    }
    if (cache.current.has(term)) {
      setData(cache.current.get(term)!);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(term)}`, { cache: "force-cache" })
      .then((r) => r.json() as Promise<Result>)
      .then((res) => {
        if (cancelled) return;
        cache.current.set(term, res);
        setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 font-heading text-2xl font-semibold tracking-tight">
        Search
      </h1>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          name="q"
          placeholder="Search receipts, people, topics…"
          className="pl-9"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
        {loading ? (
          <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        ) : null}
      </div>

      <div className="mt-6">
        {!q.trim() ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Type to search. Try &quot;GPT&quot;, &quot;NBA&quot;, &quot;arxiv&quot;, or a handle like @jin.
          </div>
        ) : loading && !data ? (
          <div className="space-y-3">
            <FeedCardSkeleton />
            <FeedCardSkeleton />
            <FeedCardSkeleton />
          </div>
        ) : data && (data.claims.length || data.profiles.length) ? (
          <div className="space-y-6">
            {data.profiles.length ? (
              <section>
                <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  People
                </h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  {data.profiles.map((p) => (
                    <Link
                      key={p.id}
                      href={`/u/${p.handle}`}
                      className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:bg-secondary"
                    >
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-secondary text-xs">
                          {initials(p.display_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{p.display_name}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          @{p.handle}
                          {p.college ? ` · ${p.college}` : ""}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
            {data.claims.length ? (
              <section>
                <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Receipts
                </h2>
                <div className="space-y-3">
                  {data.claims.map((c) => (
                    <ClaimCard key={c.id} claim={c} />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No matches for &quot;{q}&quot;.
          </div>
        )}
      </div>
    </div>
  );
}
