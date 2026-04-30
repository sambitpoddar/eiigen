import Link from "next/link";
import { ArrowRight, Sparkles, Trophy, ShieldCheck, Flame } from "lucide-react";
import { BrandMark, Wordmark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { listClaims, leaderboard } from "@/lib/db";
import { ClaimCard } from "@/components/claim/claim-card";
import { formatAccuracy } from "@/lib/reputation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";

export default async function LandingPage() {
  const [hotPage, top] = await Promise.all([
    listClaims({ tab: "trending", limit: 4 }),
    leaderboard({ limit: 5 }),
  ]);
  const hot = hotPage.items;

  return (
    <main className="min-h-dvh bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 glass border-b border-border/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark />
            <Wordmark size="md" />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/feed"
              className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
            >
              Feed
            </Link>
            <Link
              href="/leaderboard"
              className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
            >
              Leaderboard
            </Link>
            <Link
              href="/about"
              className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
            >
              About
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/feed">Open app <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 grain" aria-hidden />
        <div
          className="absolute inset-x-0 top-0 -z-10 h-[520px] opacity-60"
          aria-hidden
          style={{
            background:
              "radial-gradient(60% 50% at 50% 0%, color-mix(in oklab, var(--accent) 60%, transparent), transparent 70%)",
          }}
        />
        <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 md:pt-28 md:pb-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-3 py-1 text-xs text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5" />
              The first social network built on verified human judgment
            </div>
            <h1 className="font-heading text-5xl font-semibold leading-[1.05] tracking-tight text-balance md:text-7xl">
              Your profile isn&apos;t your resume.
              <br />
              <span className="font-serif italic font-normal text-muted-foreground">
                It&apos;s your track record.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
              Make public predictions, commitments, and recommendations.
              The community resolves them. Over time, you build something AI can&apos;t fake — a
              public, verifiable record of being right.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="rounded-full px-6">
                <Link href="/feed">
                  Start your record <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="lg" className="rounded-full px-6">
                <Link href="/about">Why this matters</Link>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              No follower counts. No vanity metrics. Just receipts.
            </p>
          </div>

          {/* Pillars */}
          <div className="mx-auto mt-16 grid max-w-4xl grid-cols-1 gap-3 md:grid-cols-3">
            <Pillar
              icon={<ShieldCheck className="h-4 w-4" />}
              title="Verified, not claimed"
              body="Predictions are tagged with a resolve date and decided by the community."
            />
            <Pillar
              icon={<Trophy className="h-4 w-4" />}
              title="Calibration that compounds"
              body="Bronze, Silver, Gold tiers earned by sample size — not by being loud."
            />
            <Pillar
              icon={<Flame className="h-4 w-4" />}
              title="Built to spread"
              body="Campus leaderboards turn judgment into a sport you can win."
            />
          </div>
        </div>
      </section>

      {/* Live preview */}
      <section className="mx-auto max-w-6xl px-4 pb-20">
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-heading text-xl font-semibold">Live receipts</h2>
              <Link
                href="/feed"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Open feed →
              </Link>
            </div>
            <div className="space-y-3">
              {hot.map((c) => (
                <ClaimCard key={c.id} claim={c} compact />
              ))}
            </div>
          </div>

          <aside>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-heading text-xl font-semibold">Most calibrated</h2>
              <Link
                href="/leaderboard"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Leaderboard →
              </Link>
            </div>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
              {top.map((row) => (
                <li
                  key={row.profile_id}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <span className="w-5 text-center font-mono text-xs text-muted-foreground">
                    {row.rank}
                  </span>
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{initials(row.display_name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/u/${row.handle}`}
                      className="block truncate text-sm font-medium hover:underline"
                    >
                      {row.display_name}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      @{row.handle}
                      {row.college ? ` · ${row.college}` : ""}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm tabular-nums">
                      {formatAccuracy(row.correct_count, row.resolved_count)}
                    </div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {row.resolved_count} resolved
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <footer className="border-t border-border/60 bg-card/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-xs text-muted-foreground md:flex-row">
          <div className="flex items-center gap-2">
            <BrandMark className="h-6 w-6" />
            <Wordmark size="sm" />
            <span>· Where your track record begins.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/about" className="hover:text-foreground">About</Link>
            <Link href="/feed" className="hover:text-foreground">Feed</Link>
            <Link href="/leaderboard" className="hover:text-foreground">Leaderboard</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

function Pillar({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
        {icon}
      </div>
      <div className="font-heading text-sm font-semibold">{title}</div>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
