import Link from "next/link";
import { Suspense } from "react";
import {
  listClaims,
  leaderboard,
  getCurrentProfile,
  getTodaysPrompt,
} from "@/lib/db";
import { FEED_TABS, type FeedTab } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { ArrowRight, Plus, Sparkles, Flame } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";
import { formatAccuracy } from "@/lib/reputation";
import { InfiniteFeed } from "@/components/infinite-feed";
import { FeedTabs } from "@/components/feed-tabs";
import { DailyPromptCard } from "@/components/daily-prompt-card";
import { FeedSkeleton } from "@/components/skeleton/feed-card-skeleton";

export const dynamic = "force-dynamic";

export default async function FeedPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const tab: FeedTab = (FEED_TABS as readonly string[]).includes(sp.tab ?? "")
    ? (sp.tab as FeedTab)
    : "trending";

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section>
        {/* Greeting / compose CTA */}
        <Suspense fallback={null}>
          <FeedHeader />
        </Suspense>

        {/* Tabs */}
        <FeedTabs active={tab} />

        {/* Daily prompt */}
        <Suspense fallback={null}>
          <PromptSlot />
        </Suspense>

        {/* Compose teaser */}
        <Suspense fallback={null}>
          <ComposeTeaser />
        </Suspense>

        {/* Feed */}
        <Suspense fallback={<FeedSkeleton count={5} />}>
          <FeedBody tab={tab} />
        </Suspense>
      </section>

      <aside className="hidden xl:block">
        <div className="sticky top-6 space-y-4">
          <Suspense fallback={null}>
            <RightRail />
          </Suspense>
        </div>
      </aside>
    </div>
  );
}

async function FeedHeader() {
  const me = await getCurrentProfile();
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Receipts
        </h1>
        <p className="text-sm text-muted-foreground">
          {me
            ? `Welcome back, ${me.display_name.split(" ")[0]}.`
            : "Public predictions, commitments, and recommendations."}
        </p>
      </div>
      <Button asChild className="rounded-full">
        <Link href="/new">
          <Plus className="mr-1 h-4 w-4" />
          New receipt
        </Link>
      </Button>
    </div>
  );
}

async function PromptSlot() {
  const prompt = await getTodaysPrompt();
  if (!prompt) return null;
  return (
    <div className="mb-4">
      <DailyPromptCard prompt={prompt} />
    </div>
  );
}

async function ComposeTeaser() {
  const me = await getCurrentProfile();
  return (
    <Link
      href="/new"
      className="mb-4 flex items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 p-4 text-sm text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
    >
      <Avatar className="h-9 w-9">
        <AvatarFallback className="bg-secondary text-xs">
          {initials(me?.display_name)}
        </AvatarFallback>
      </Avatar>
      <span className="flex-1">
        What&apos;s your call? Drop a prediction, commitment, or rec…
      </span>
      <span className="hidden text-xs text-muted-foreground sm:inline">
        press <kbd className="rounded border border-border bg-background px-1 py-0.5 font-mono">N</kbd>
      </span>
    </Link>
  );
}

async function FeedBody({ tab }: { tab: FeedTab }) {
  const page = await listClaims({ tab, limit: 8 });
  if (page.items.length === 0) {
    return <EmptyState tab={tab} />;
  }
  return <InfiniteFeed key={tab} initial={page} tab={tab} />;
}

async function RightRail() {
  const top = await leaderboard({ limit: 5 });
  return (
    <>
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5" />
          Most calibrated
        </div>
        <ul className="space-y-3">
          {top.map((row) => (
            <li key={row.profile_id} className="flex items-center gap-3">
              <span className="w-4 text-center font-mono text-xs text-muted-foreground">
                {row.rank}
              </span>
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-secondary text-[10px]">
                  {initials(row.display_name)}
                </AvatarFallback>
              </Avatar>
              <Link href={`/u/${row.handle}`} className="min-w-0 flex-1">
                <div className="truncate text-sm">{row.display_name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  @{row.handle}
                </div>
              </Link>
              <div className="text-right">
                <div className="font-mono text-xs tabular-nums">
                  {formatAccuracy(row.correct_count, row.resolved_count)}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <Link
          href="/leaderboard"
          className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          Full leaderboard <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-accent/30 p-4">
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Why eiign
        </div>
        <p className="mt-2 text-sm text-pretty">
          In a world full of AI-generated takes, a verified track record is
          the scarcest signal on the internet.
        </p>
        <Link
          href="/about"
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium hover:underline"
        >
          Read the manifesto <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </>
  );
}

function EmptyState({ tab }: { tab: FeedTab }) {
  const messages: Record<FeedTab, string> = {
    trending: "Nothing trending yet. Be the spark.",
    hot: "Nothing on fire yet. Be the first.",
    new: "No fresh receipts. Drop one and start your record.",
    "closing-soon": "No claims about to resolve.",
    following: "Follow people on the leaderboard to see their calls here.",
  };
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center">
      <div className="mx-auto mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
        <Flame className="h-4 w-4" />
      </div>
      <h3 className="font-heading text-lg">{messages[tab]}</h3>
      <Button asChild className="mt-4 rounded-full">
        <Link href="/new">Make your first call</Link>
      </Button>
    </div>
  );
}
