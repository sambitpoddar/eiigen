export function LeaderboardSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="animate-pulse divide-y divide-border rounded-2xl border border-border bg-card">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-4">
          <div className="w-6 text-center">
            <div className="mx-auto h-3 w-3 rounded bg-muted" />
          </div>
          <div className="h-9 w-9 rounded-full bg-muted" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-32 rounded bg-muted" />
            <div className="h-2.5 w-20 rounded bg-muted/70" />
          </div>
          <div className="h-5 w-12 rounded bg-muted/60" />
        </div>
      ))}
    </div>
  );
}

export function CommentsSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-muted" />
            <div className="h-2.5 w-24 rounded bg-muted/80" />
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="h-3 w-full rounded bg-muted" />
            <div className="h-3 w-2/3 rounded bg-muted/70" />
          </div>
        </div>
      ))}
    </div>
  );
}
