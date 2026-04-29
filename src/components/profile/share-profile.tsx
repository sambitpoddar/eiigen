"use client";

import * as React from "react";
import { Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ShareProfileButton({ handle }: { handle: string }) {
  const [copied, setCopied] = React.useState(false);
  async function onClick() {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/u/${handle}`
        : `/u/${handle}`;
    if (navigator.share) {
      try {
        await navigator.share({ url, title: `@${handle} on eiign` });
        return;
      } catch {
        // ignore
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // noop
    }
  }
  return (
    <Button variant="outline" size="sm" onClick={onClick}>
      {copied ? (
        <>
          <Check className="mr-1 h-3.5 w-3.5" /> Copied
        </>
      ) : (
        <>
          <Share2 className="mr-1 h-3.5 w-3.5" /> Share
        </>
      )}
    </Button>
  );
}
