"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, compactNumber } from "@/lib/utils";
import { toggleWatchAction } from "@/app/actions/claims";
import { toast } from "sonner";

export function WatchButton({
  claimId,
  initiallyWatching,
  initialCount,
  size = "sm",
}: {
  claimId: string;
  initiallyWatching: boolean;
  initialCount: number;
  size?: "sm" | "md";
}) {
  const [watching, setWatching] = React.useState(initiallyWatching);
  const [count, setCount] = React.useState(initialCount);
  const [pending, start] = React.useTransition();

  function onClick() {
    setWatching((prev) => {
      const next = !prev;
      setCount((n) => Math.max(0, n + (next ? 1 : -1)));
      return next;
    });
    start(async () => {
      try {
        await toggleWatchAction(claimId);
      } catch {
        setWatching((prev) => {
          const next = !prev;
          setCount((n) => Math.max(0, n + (next ? 1 : -1)));
          return next;
        });
        toast.error("Couldn't update watch");
      }
    });
  }

  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={pending}
      variant={watching ? "default" : "outline"}
      size={size === "md" ? "default" : "sm"}
      className={cn("gap-1.5 rounded-full", watching && "shadow-sm")}
      aria-pressed={watching}
    >
      {watching ? (
        <>
          <EyeOff className="h-3.5 w-3.5" />
          Watching
        </>
      ) : (
        <>
          <Eye className="h-3.5 w-3.5" />
          Watch this call
        </>
      )}
      <span className="ml-1 rounded-full bg-foreground/10 px-1.5 py-0.5 text-[10px] tabular-nums">
        {compactNumber(count)}
      </span>
    </Button>
  );
}
