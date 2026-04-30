"use client";

import Link from "next/link";
import { useTransition, useState } from "react";
import { Heart, MessageSquare, Clock, ExternalLink, Eye } from "lucide-react";
import { motion } from "framer-motion";
import type { ClaimWithAuthor, ReactionKind } from "@/lib/types";
import { CATEGORIES, CLAIM_TYPE_LABEL, REACTIONS } from "@/lib/constants";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, initials, relativeTime, compactNumber, timeUntil } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { toggleCheerAction, toggleReactionAction } from "@/app/actions/claims";
import { toast } from "sonner";
import { formatAccuracy } from "@/lib/reputation";

const TYPE_TONE: Record<string, string> = {
  prediction:
    "bg-chart-3/15 text-chart-3 ring-1 ring-inset ring-chart-3/30",
  commitment:
    "bg-chart-2/15 text-chart-2 ring-1 ring-inset ring-chart-2/30",
  recommendation:
    "bg-chart-4/15 text-chart-4 ring-1 ring-inset ring-chart-4/30",
};

const STATUS_TONE: Record<string, string> = {
  open: "bg-secondary text-secondary-foreground",
  resolved_true:
    "bg-success/15 text-success ring-1 ring-inset ring-success/30",
  resolved_false:
    "bg-destructive/15 text-destructive ring-1 ring-inset ring-destructive/30",
  resolved_partial:
    "bg-warning/15 text-warning-foreground ring-1 ring-inset ring-warning/30",
  expired: "bg-muted text-muted-foreground",
  cancelled: "bg-muted text-muted-foreground",
  resolving: "bg-warning/15 text-warning-foreground",
};

const STATUS_LABEL: Record<string, string> = {
  open: "Open",
  resolved_true: "Resolved · True",
  resolved_false: "Resolved · False",
  resolved_partial: "Partial",
  expired: "Expired",
  cancelled: "Cancelled",
  resolving: "Resolving",
};

export function ClaimCard({
  claim,
  compact,
  priority,
}: {
  claim: ClaimWithAuthor;
  compact?: boolean;
  priority?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [optimisticCheered, setOptimisticCheered] = useState(claim.viewer_cheered ?? false);
  const [optimisticCount, setOptimisticCount] = useState(claim.cheers_count);
  const [reactionState, setReactionState] = useState<{
    counts: Record<ReactionKind, number>;
    mine: Set<ReactionKind>;
  }>(() => ({
    counts: { ...claim.reactions },
    mine: new Set(claim.viewer_reactions ?? []),
  }));
  void priority;

  const category = CATEGORIES.find((c) => c.id === claim.category);
  const due = timeUntil(claim.resolve_by);

  function onCheer() {
    setOptimisticCheered((c) => {
      const next = !c;
      setOptimisticCount((n) => Math.max(0, n + (next ? 1 : -1)));
      return next;
    });
    startTransition(async () => {
      try {
        await toggleCheerAction(claim.id);
      } catch {
        setOptimisticCheered((c) => {
          const next = !c;
          setOptimisticCount((n) => Math.max(0, n + (next ? 1 : -1)));
          return next;
        });
        toast.error("Couldn't save reaction");
      }
    });
  }

  function onReact(kind: ReactionKind) {
    setReactionState((prev) => {
      const mine = new Set(prev.mine);
      const counts = { ...prev.counts };
      if (mine.has(kind)) {
        mine.delete(kind);
        counts[kind] = Math.max(0, counts[kind] - 1);
      } else {
        mine.add(kind);
        counts[kind] = counts[kind] + 1;
      }
      return { mine, counts };
    });
    startTransition(async () => {
      try {
        await toggleReactionAction(claim.id, kind);
      } catch {
        toast.error("Couldn't save reaction");
      }
    });
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all hover:border-foreground/20 hover:shadow-sm md:p-5",
      )}
    >
      <div className="flex items-start gap-3">
        <Link href={`/u/${claim.author.handle}`} className="shrink-0">
          <Avatar className="h-10 w-10 ring-1 ring-border">
            {claim.author.avatar_url ? (
              <AvatarImage src={claim.author.avatar_url} alt={claim.author.display_name} />
            ) : null}
            <AvatarFallback className="bg-secondary text-xs font-medium">
              {initials(claim.author.display_name)}
            </AvatarFallback>
          </Avatar>
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
            <Link
              href={`/u/${claim.author.handle}`}
              className="font-semibold hover:underline"
            >
              {claim.author.display_name}
            </Link>
            <span className="text-muted-foreground">@{claim.author.handle}</span>
            {claim.author.resolved_count > 0 ? (
              <span className="hidden items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-secondary-foreground sm:inline-flex">
                {formatAccuracy(claim.author.correct_count, claim.author.resolved_count)}
                <span className="opacity-60">· {claim.author.resolved_count}</span>
              </span>
            ) : null}
            <span className="text-muted-foreground">·</span>
            <time
              dateTime={claim.created_at}
              className="text-xs text-muted-foreground"
              title={new Date(claim.created_at).toLocaleString()}
            >
              {relativeTime(claim.created_at)}
            </time>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide",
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
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px]",
                STATUS_TONE[claim.status] ?? "bg-secondary",
              )}
            >
              {STATUS_LABEL[claim.status] ?? claim.status}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[11px] tabular-nums",
                due.isPast ? "text-muted-foreground" : "text-foreground/80",
              )}
            >
              <Clock className="h-3 w-3" />
              {due.text}
            </span>
          </div>

          <Link href={`/c/${claim.id}`} className="mt-2 block">
            <h3
              className={cn(
                "font-heading text-balance leading-snug",
                compact ? "text-base" : "text-lg",
              )}
            >
              {claim.title}
            </h3>
            {!compact && claim.body ? (
              <p className="mt-1.5 line-clamp-3 text-pretty text-sm text-muted-foreground">
                {claim.body}
              </p>
            ) : null}
          </Link>

          {claim.evidence_url ? (
            <a
              href={claim.evidence_url}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              {new URL(claim.evidence_url).hostname.replace(/^www\./, "")}
            </a>
          ) : null}

          <div className="mt-3 flex items-center gap-1 text-muted-foreground">
            <button
              type="button"
              onClick={onCheer}
              disabled={isPending}
              aria-pressed={optimisticCheered}
              aria-label={optimisticCheered ? "Remove cheer" : "Cheer"}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors hover:bg-secondary",
                optimisticCheered && "text-foreground",
              )}
            >
              <Heart
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  optimisticCheered && "fill-destructive text-destructive scale-110",
                )}
              />
              <span className="tabular-nums">{compactNumber(optimisticCount)}</span>
            </button>
            <Link
              href={`/c/${claim.id}#comments`}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs hover:bg-secondary"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span className="tabular-nums">{compactNumber(claim.comments_count)}</span>
            </Link>
            <div className="hidden items-center gap-0.5 sm:flex">
              {REACTIONS.filter((r) => r.kind !== "cheer").map((r) => {
                const on = reactionState.mine.has(r.kind);
                const n = reactionState.counts[r.kind] ?? 0;
                return (
                  <button
                    key={r.kind}
                    type="button"
                    onClick={() => onReact(r.kind)}
                    disabled={isPending}
                    aria-pressed={on}
                    aria-label={r.label}
                    title={r.label}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs transition-colors hover:bg-secondary",
                      on && "bg-secondary text-foreground",
                    )}
                  >
                    <span className={cn("text-sm leading-none", on && "scale-110")}>{r.emoji}</span>
                    {n > 0 ? <span className="tabular-nums text-[10px]">{compactNumber(n)}</span> : null}
                  </button>
                );
              })}
            </div>
            <span className="ml-auto inline-flex items-center gap-1 text-[11px] tabular-nums">
              <Eye className="h-3 w-3" />
              {compactNumber(claim.views_count)}
              {claim.status !== "open" ? (
                <span className="ml-2">
                  {claim.votes_true}/{claim.votes_true + claim.votes_false} voted true
                </span>
              ) : null}
            </span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
