"use client";

import { useState, useTransition } from "react";
import { Heart, MessageSquare, Share2 } from "lucide-react";
import { cn, compactNumber } from "@/lib/utils";
import { toggleCheerAction } from "@/app/actions/claims";
import { toast } from "sonner";

export function ClaimInteractionBar({
  claimId,
  cheersCount,
  commentsCount,
  initialCheered,
}: {
  claimId: string;
  cheersCount: number;
  commentsCount: number;
  initialCheered: boolean;
}) {
  const [cheered, setCheered] = useState(initialCheered);
  const [count, setCount] = useState(cheersCount);
  const [isPending, startTransition] = useTransition();

  function onCheer() {
    setCheered((prev) => {
      const next = !prev;
      setCount((n) => Math.max(0, n + (next ? 1 : -1)));
      return next;
    });
    startTransition(async () => {
      try {
        await toggleCheerAction(claimId);
      } catch {
        setCheered((prev) => {
          const next = !prev;
          setCount((n) => Math.max(0, n + (next ? 1 : -1)));
          return next;
        });
        toast.error("Couldn't save reaction");
      }
    });
  }

  async function onShare() {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/c/${claimId}`
        : `/c/${claimId}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "oRIGIN receipt", url });
        return;
      } catch {
        // ignore
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy link");
    }
  }

  return (
    <div className="flex items-center gap-1 text-muted-foreground">
      <button
        type="button"
        onClick={onCheer}
        disabled={isPending}
        aria-pressed={cheered}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition-colors hover:bg-secondary",
          cheered && "text-foreground",
        )}
      >
        <Heart
          className={cn(
            "h-4 w-4 transition-transform",
            cheered && "fill-destructive text-destructive scale-110",
          )}
        />
        <span className="tabular-nums">{compactNumber(count)}</span>
      </button>
      <div className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm">
        <MessageSquare className="h-4 w-4" />
        <span className="tabular-nums">{compactNumber(commentsCount)}</span>
      </div>
      <button
        type="button"
        onClick={onShare}
        className="ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm transition-colors hover:bg-secondary"
      >
        <Share2 className="h-4 w-4" />
        <span>Share</span>
      </button>
    </div>
  );
}
