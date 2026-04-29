"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Send } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createCommentAction } from "@/app/actions/claims";
import type { CommentWithAuthor } from "@/lib/types";
import { initials, relativeTime } from "@/lib/utils";
import { toast } from "sonner";

export function CommentThread({
  claimId,
  comments,
  currentUserName,
}: {
  claimId: string;
  comments: CommentWithAuthor[];
  currentUserName: string | null;
}) {
  const [local, setLocal] = useState(comments);
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    const b = body.trim();
    if (!b) return;
    startTransition(async () => {
      try {
        const c = await createCommentAction(claimId, b);
        const newComment: CommentWithAuthor = {
          ...c,
          author: {
            id: "u_you",
            handle: "you",
            display_name: currentUserName ?? "You",
            avatar_url: null,
          },
        };
        setLocal((prev) => [...prev, newComment]);
        setBody("");
      } catch {
        toast.error("Couldn't post comment");
      }
    });
  }

  return (
    <div className="space-y-4">
      {/* Composer */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-start gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-secondary text-xs">
              {initials(currentUserName ?? "You")}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <Textarea
              rows={2}
              placeholder="Say something calibrated…"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  submit();
                }
              }}
              maxLength={1000}
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                ⌘/Ctrl + Enter to post
              </span>
              <Button size="sm" onClick={submit} disabled={pending || body.trim().length === 0}>
                {pending ? (
                  <>
                    <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                    Posting…
                  </>
                ) : (
                  <>
                    <Send className="mr-1 h-3.5 w-3.5" />
                    Post
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* List */}
      {local.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No comments yet. Start the discussion.
        </div>
      ) : (
        <ul className="space-y-3">
          {local.map((c) => (
            <li key={c.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start gap-3">
                <Link href={`/u/${c.author.handle}`}>
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-secondary text-[10px]">
                      {initials(c.author.display_name)}
                    </AvatarFallback>
                  </Avatar>
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm">
                    <Link href={`/u/${c.author.handle}`} className="font-medium hover:underline">
                      {c.author.display_name}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      @{c.author.handle} · {relativeTime(c.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{c.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
