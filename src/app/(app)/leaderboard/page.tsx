import Link from "next/link";
import { Trophy, Flame } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn, initials, compactNumber } from "@/lib/utils";
import { leaderboard, listColleges } from "@/lib/db";
import { formatAccuracy } from "@/lib/reputation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leaderboard" };

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ scope?: string; college?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const scope = sp.scope === "college" ? "college" : "global";
  const college = sp.college || null;
  const [rows, colleges] = await Promise.all([
    leaderboard({
      scope: scope === "college" ? "college" : "global",
      college,
      limit: 100,
    }),
    listColleges(),
  ]);

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
          <Trophy className="h-3.5 w-3.5" />
          Most calibrated humans on the internet
        </div>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight">
          Leaderboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Ranked by Wilson-score lower bound on accuracy — so small samples don&apos;t pad.
        </p>
      </header>

      {/* Scope tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <ScopeLink
          href="/leaderboard"
          active={scope === "global"}
          label="Global"
        />
        <ScopeLink
          href="/leaderboard?scope=college"
          active={scope === "college" && !college}
          label="Campus"
        />
        {colleges.map((c) => (
          <ScopeLink
            key={c}
            href={`/leaderboard?scope=college&college=${encodeURIComponent(c)}`}
            active={scope === "college" && college === c}
            label={c}
          />
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No resolved claims yet in this scope.
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
          {rows.map((row, i) => (
            <li
              key={row.profile_id}
              className={cn(
                "flex items-center gap-3 px-4 py-3 md:px-5",
                i === 0 &&
                  "bg-gradient-to-r from-warning/10 via-transparent to-transparent",
              )}
            >
              <span className="w-8 text-center font-mono text-sm text-muted-foreground tabular-nums">
                {medal(row.rank) ?? row.rank}
              </span>
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-secondary text-xs">
                  {initials(row.display_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/u/${row.handle}`}
                  className="block truncate text-sm font-medium hover:underline"
                >
                  {row.display_name}
                </Link>
                <div className="truncate text-xs text-muted-foreground">
                  @{row.handle}
                  {row.college ? ` · ${row.college}` : ""}
                </div>
              </div>
              <div className="flex items-center gap-3 text-right">
                {row.streak > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] text-warning-foreground">
                    <Flame className="h-3 w-3" />
                    {row.streak}
                  </span>
                ) : null}
                <div>
                  <div className="font-mono text-sm tabular-nums">
                    {formatAccuracy(row.correct_count, row.resolved_count)}
                  </div>
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {compactNumber(row.resolved_count)} resolved
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function medal(rank: number) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return null;
}

function ScopeLink({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-card hover:bg-secondary",
      )}
    >
      {label}
    </Link>
  );
}
