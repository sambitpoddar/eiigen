"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Calendar, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORIES,
  CLAIM_TYPES,
  CLAIM_TYPE_DESCRIPTION,
  CLAIM_TYPE_LABEL,
  type ClaimType,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { createClaimAction } from "@/app/actions/claims";
import { toast } from "sonner";

const TYPE_TONE: Record<ClaimType, string> = {
  prediction: "from-chart-3/30 to-chart-3/5 border-chart-3/40",
  commitment: "from-chart-2/30 to-chart-2/5 border-chart-2/40",
  recommendation: "from-chart-4/30 to-chart-4/5 border-chart-4/40",
};

function defaultResolveDate(type: ClaimType): string {
  const d = new Date();
  if (type === "commitment") d.setDate(d.getDate() + 30);
  else if (type === "recommendation") d.setDate(d.getDate() + 90);
  else d.setDate(d.getDate() + 60);
  return d.toISOString().slice(0, 10);
}

export function NewClaimForm() {
  const router = useRouter();
  const [type, setType] = useState<ClaimType>("prediction");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<string>("tech");
  const [evidence, setEvidence] = useState("");
  const [resolveBy, setResolveBy] = useState(defaultResolveDate("prediction"));
  const [pending, startTransition] = useTransition();

  function setTypeAndDate(next: ClaimType) {
    setType(next);
    setResolveBy(defaultResolveDate(next));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 8) {
      toast.error("Make the call clearer — at least 8 characters.");
      return;
    }
    if (!resolveBy) {
      toast.error("Pick a resolve-by date.");
      return;
    }
    startTransition(async () => {
      try {
        const { id } = await createClaimAction({
          type,
          title,
          body: body || undefined,
          category,
          evidence_url: evidence || undefined,
          resolve_by: new Date(resolveBy + "T23:59:59Z").toISOString(),
        });
        toast.success("Receipt posted. The clock starts now.");
        router.push(`/c/${id}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to post";
        toast.error(msg);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {/* Type picker */}
      <div>
        <Label className="mb-2 block text-xs uppercase tracking-wide text-muted-foreground">
          Type of receipt
        </Label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {CLAIM_TYPES.map((t) => {
            const active = type === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeAndDate(t)}
                className={cn(
                  "rounded-xl border bg-gradient-to-br p-4 text-left transition-all",
                  TYPE_TONE[t],
                  active
                    ? "ring-2 ring-foreground"
                    : "opacity-80 hover:opacity-100",
                )}
              >
                <div className="text-sm font-semibold">
                  {CLAIM_TYPE_LABEL[t]}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {CLAIM_TYPE_DESCRIPTION[t]}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Title */}
      <div>
        <Label htmlFor="title">Your call</Label>
        <Input
          id="title"
          autoFocus
          placeholder={
            type === "prediction"
              ? "e.g. Apple ships a foldable iPhone in 2026."
              : type === "commitment"
                ? "e.g. I will ship my project to App Store by July 1."
                : "e.g. Read 'The Bitter Lesson' before any other AI essay."
          }
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={220}
        />
        <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>Be specific. Vague claims hurt your record.</span>
          <span className="tabular-nums">{title.length}/220</span>
        </div>
      </div>

      {/* Body */}
      <div>
        <Label htmlFor="body">Reasoning <span className="text-muted-foreground">(optional)</span></Label>
        <Textarea
          id="body"
          rows={4}
          placeholder="Why do you believe this? Add the model that led you here."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={2000}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Category */}
        <div>
          <Label className="mb-2 block">Category</Label>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:bg-secondary",
                  )}
                >
                  <span>{c.emoji}</span>
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Resolve by */}
        <div>
          <Label htmlFor="resolve_by" className="mb-2 block">
            Resolve by
          </Label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="resolve_by"
              type="date"
              className="pl-9"
              value={resolveBy}
              onChange={(e) => setResolveBy(e.target.value)}
              min={new Date().toISOString().slice(0, 10)}
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Voting opens on this date. Default depends on type.
          </p>
        </div>
      </div>

      {/* Evidence */}
      <div>
        <Label htmlFor="evidence">Evidence link <span className="text-muted-foreground">(optional)</span></Label>
        <Input
          id="evidence"
          type="url"
          inputMode="url"
          placeholder="https://…"
          value={evidence}
          onChange={(e) => setEvidence(e.target.value)}
        />
        <p className="mt-1 text-xs text-muted-foreground">
          Optional. Useful for recommendations and context.
        </p>
      </div>

      {/* Preview */}
      <AnimatePresence>
        {title.length >= 8 ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="rounded-xl border border-border bg-card p-4"
          >
            <div className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">
              Preview
            </div>
            <div className="font-heading text-base text-balance">{title}</div>
            {body ? (
              <div className="mt-1 text-sm text-muted-foreground">{body}</div>
            ) : null}
            <div className="mt-2 text-xs text-muted-foreground">
              Resolves {new Date(resolveBy).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="ghost" onClick={() => history.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending} className="rounded-full">
          {pending ? (
            <>
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              Posting…
            </>
          ) : (
            <>
              Post receipt <ArrowRight className="ml-1 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
