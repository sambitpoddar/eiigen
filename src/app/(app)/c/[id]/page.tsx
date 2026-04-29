import { notFound } from "next/navigation";
import Link from "next/link";
import dynamicImport from "next/dynamic";
import { ArrowLeft, Clock, ExternalLink } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ClaimInteractionBar } from "@/components/claim/claim-interaction-bar";
import { WatchButton } from "@/components/watch-button";
import { CATEGORIES, CLAIM_TYPE_LABEL } from "@/lib/constants";
import { getClaim, listComments, getCurrentProfile, recordView } from "@/lib/db";
import { CommentsSkeleton } from "@/components/skeleton/leaderboard-skeleton";

// Lazy-load heavy interactive components below the fold.
const VotePanel = dynamicImport(
  () => import("@/components/claim/vote-panel").then((m) => m.VotePanel),
  { ssr: false, loading: () => <div className="h-32 animate-pulse rounded-xl bg-muted/40" /> },
);
const CommentThread = dynamicImport(
  () => import("@/components/claim/comment-thread").then((m) => m.CommentThread),
  { ssr: false, loading: () => <CommentsSkeleton /> },
);
import {
  cn,
  initials,
  relativeTime,
  timeUntil,
} from "@/lib/utils";
import { formatAccuracy } from "@/lib/reputation";

export const dynamic = "force-dynamic";

const TYPE_TONE: Record<string, string> = {
  prediction: "bg-chart-3/15 text-chart-3 ring-chart-3/30",
  commitment: "bg-chart-2/15 text-chart-2 ring-chart-2/30",
  recommendation: "bg-chart-4/15 text-chart-4 ring-chart-4/30",
};

const STATUS_LABEL: Record<string, string> = {
  open: "Open",
  resolved_true: "Resolved · True",
  resolved_false: "Resolved · False",
  resolved_partial: "Partial",
  expired: "Expired",
  cancelled: "Cancelled",
  resolving: "Voting",
};

export default async function ClaimDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [claim, comments, me] = await Promise.all([
    getClaim(id),
    listComments(id),
    getCurrentProfile(),
  ]);
  if (!claim) notFound();
  // Best-effort server-side view (uniques in demo store).
  await recordView(id);

  const category = CATEGORIES.find((c) => c.id === claim.category);
  const due = timeUntil(claim.resolve_by);
  const votingOpen =
    new Date(claim.resolve_by).getTime() < Date.now() &&
    (claim.status === "open" ||
      claim.status === "resolving" ||
      claim.status === "expired");
  const isResolved =
    claim.status === "resolved_true" ||
    claim.status === "resolved_false" ||
    claim.status === "resolved_partial";

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/feed"><ArrowLeft className="mr-1 h-4 w-4" /> Back</Link>
        </Button>
      </div>

      <article className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="p-5 md:p-7">
          {/* Author */}
          <div className="flex items-start gap-3">
            <Link href={`/u/${claim.author.handle}`} className="shrink-0">
              <Avatar className="h-11 w-11 ring-1 ring-border">
                {claim.author.avatar_url ? (
                  <AvatarImage src={claim.author.avatar_url} alt={claim.author.display_name} />
                ) : null}
                <AvatarFallback className="bg-secondary text-xs font-medium">
                  {initials(claim.author.display_name)}
                </AvatarFallback>
              </Avatar>
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 text-sm">
                <Link href={`/u/${claim.author.handle}`} className="font-semibold hover:underline">
                  {claim.author.display_name}
                </Link>
                <span className="text-muted-foreground">@{claim.author.handle}</span>
                {claim.author.college ? (
                  <span className="text-xs text-muted-foreground">· {claim.author.college}</span>
                ) : null}
                {claim.author.resolved_count > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium tabular-nums">
                    {formatAccuracy(claim.author.correct_count, claim.author.resolved_count)}
                    <span className="opacity-60">· {claim.author.resolved_count}</span>
                  </span>
                ) : null}
              </div>
              <div className="text-xs text-muted-foreground">
                Posted {relativeTime(claim.created_at)}
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ring-1 ring-inset",
                TYPE_TONE[claim.type],
              )}
            >
              {CLAIM_TYPE_LABEL[claim.type]}
            </span>
            {category ? (
              <Badge variant="secondary" className="rounded-md text-[10px]">
                <span className="mr-1">{category.emoji}</span>
                {category.label}
              </Badge>
            ) : null}
            <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 text-[10px]">
              {STATUS_LABEL[claim.status] ?? claim.status}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
              <Clock className="h-3 w-3" />
              {due.text}
            </span>
          </div>

          {/* Title + body */}
          <h1 className="mt-4 text-balance font-heading text-2xl font-semibold leading-tight md:text-3xl">
            {claim.title}
          </h1>
          {claim.body ? (
            <p className="mt-3 whitespace-pre-wrap text-pretty text-base text-muted-foreground">
              {claim.body}
            </p>
          ) : null}

          {claim.evidence_url ? (
            <a
              href={claim.evidence_url}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-4 inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {new URL(claim.evidence_url).hostname.replace(/^www\./, "")}
            </a>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border bg-card/50 px-5 py-3 md:px-7">
          <ClaimInteractionBar
            claimId={claim.id}
            cheersCount={claim.cheers_count}
            commentsCount={claim.comments_count}
            initialCheered={claim.viewer_cheered ?? false}
          />
          <WatchButton
            claimId={claim.id}
            initiallyWatching={claim.viewer_watching ?? false}
            initialCount={claim.watchers_count}
          />
        </div>
      </article>

      {/* Resolution */}
      <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold">Resolution</h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            Resolves{" "}
            {new Date(claim.resolve_by).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>

        {isResolved ? (
          <div
            className={cn(
              "rounded-xl px-4 py-3 text-sm ring-1 ring-inset",
              claim.status === "resolved_true"
                ? "bg-success/10 text-success ring-success/30"
                : claim.status === "resolved_false"
                  ? "bg-destructive/10 text-destructive ring-destructive/30"
                  : "bg-warning/10 text-warning-foreground ring-warning/30",
            )}
          >
            <div className="font-medium">
              {STATUS_LABEL[claim.status]}
            </div>
            <div className="text-muted-foreground">
              Community voted {claim.votes_true} true · {claim.votes_false} false
              {claim.votes_unclear ? ` · ${claim.votes_unclear} unclear` : ""}
            </div>
          </div>
        ) : votingOpen ? (
          <VotePanel
            claimId={claim.id}
            viewerVote={claim.viewer_voted ?? null}
            votesTrue={claim.votes_true}
            votesFalse={claim.votes_false}
            votesUnclear={claim.votes_unclear}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-background p-5 text-center text-sm text-muted-foreground">
            <div className="mb-1 font-medium text-foreground">Clock is running</div>
            <div>
              Voting opens on{" "}
              {new Date(claim.resolve_by).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
              . Any user can submit a verdict once the date passes.
            </div>
          </div>
        )}
      </section>

      {/* Comments */}
      <section id="comments" className="mt-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-heading text-lg font-semibold">Discussion</h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {comments.length} comment{comments.length === 1 ? "" : "s"}
          </span>
        </div>
        <CommentThread
          claimId={claim.id}
          comments={comments}
          currentUserName={me?.display_name ?? null}
        />
      </section>
    </div>
  );
}
