"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, XCircle, HelpCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { castVoteAction } from "@/app/actions/claims";
import type { VoteVerdict } from "@/lib/constants";
import { toast } from "sonner";

const OPTIONS: { verdict: VoteVerdict; label: string; Icon: typeof CheckCircle2; tone: string }[] = [
  {
    verdict: "true",
    label: "Came true",
    Icon: CheckCircle2,
    tone: "bg-success/10 text-success ring-success/30 hover:bg-success/20",
  },
  {
    verdict: "false",
    label: "Did not",
    Icon: XCircle,
    tone: "bg-destructive/10 text-destructive ring-destructive/30 hover:bg-destructive/20",
  },
  {
    verdict: "unclear",
    label: "Unclear",
    Icon: HelpCircle,
    tone: "bg-warning/10 text-warning-foreground ring-warning/30 hover:bg-warning/20",
  },
];

export function VotePanel({
  claimId,
  viewerVote,
  votesTrue,
  votesFalse,
  votesUnclear,
}: {
  claimId: string;
  viewerVote: VoteVerdict | null;
  votesTrue: number;
  votesFalse: number;
  votesUnclear: number;
}) {
  const [vote, setVote] = useState<VoteVerdict | null>(viewerVote);
  const [counts, setCounts] = useState({
    true: votesTrue,
    false: votesFalse,
    unclear: votesUnclear,
  });
  const [pending, startTransition] = useTransition();

  function cast(v: VoteVerdict) {
    const prev = vote;
    setVote(v);
    setCounts((c) => {
      const next = { ...c };
      if (prev && prev !== v) next[prev] = Math.max(0, next[prev] - 1);
      if (prev !== v) next[v] += 1;
      return next;
    });
    startTransition(async () => {
      try {
        await castVoteAction(claimId, v);
      } catch {
        setVote(prev);
        setCounts({ true: votesTrue, false: votesFalse, unclear: votesUnclear });
        toast.error("Couldn't save your vote");
      }
    });
  }

  const total = counts.true + counts.false + counts.unclear;

  return (
    <div>
      <div className="mb-3 text-xs text-muted-foreground">
        Voting is open. The community decides. A simple majority of true/false
        resolves the claim (minimum 3 votes).
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {OPTIONS.map(({ verdict, label, Icon, tone }) => {
          const count = counts[verdict];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          const active = vote === verdict;
          return (
            <button
              key={verdict}
              type="button"
              disabled={pending}
              onClick={() => cast(verdict)}
              className={cn(
                "group relative overflow-hidden rounded-xl ring-1 ring-inset p-4 text-left transition-colors",
                tone,
                active ? "ring-2 ring-foreground" : "",
              )}
              aria-pressed={active}
            >
              <div
                aria-hidden
                className="absolute inset-y-0 left-0 bg-foreground/5"
                style={{ width: `${pct}%` }}
              />
              <div className="relative flex items-center gap-2">
                <Icon className="h-4 w-4" />
                <span className="font-medium">{label}</span>
                <span className="ml-auto text-xs tabular-nums opacity-80">
                  {count} · {pct}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Your vote: <b className="font-medium text-foreground">{vote ?? "—"}</b>
        </span>
        {pending ? (
          <span className="inline-flex items-center gap-1">
            <Loader2 className="h-3 w-3 animate-spin" />
            Saving…
          </span>
        ) : null}
      </div>
      <div className="mt-4 flex items-center justify-end">
        <Button variant="ghost" size="sm" disabled>
          Flag evidence (soon)
        </Button>
      </div>
    </div>
  );
}
