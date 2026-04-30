"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createClaim,
  toggleCheer,
  toggleReaction,
  toggleWatch,
  createComment,
  castVote,
  toggleFollow,
  updateCurrentProfile,
  recordView,
  markAllNotificationsRead,
} from "@/lib/db";
import {
  CATEGORIES,
  CLAIM_TYPES,
  VOTE_VERDICTS,
} from "@/lib/constants";
import type { ReactionKind } from "@/lib/types";

const newClaimSchema = z.object({
  type: z.enum(CLAIM_TYPES),
  title: z.string().min(8).max(220),
  body: z.string().max(2000).optional(),
  category: z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]),
  evidence_url: z.string().url().optional().or(z.literal("")),
  resolve_by: z.string().min(8),
});

export async function createClaimAction(input: z.input<typeof newClaimSchema>) {
  const parsed = newClaimSchema.parse(input);
  const claim = await createClaim({
    type: parsed.type,
    title: parsed.title,
    body: parsed.body,
    category: parsed.category,
    evidence_url: parsed.evidence_url || undefined,
    resolve_by: parsed.resolve_by,
  });
  revalidatePath("/feed");
  revalidatePath("/me");
  revalidatePath("/");
  return { id: claim.id };
}

export async function toggleCheerAction(claimId: string) {
  const r = await toggleCheer(claimId);
  revalidatePath(`/c/${claimId}`);
  return r;
}

export async function toggleReactionAction(
  claimId: string,
  kind: ReactionKind,
) {
  const r = await toggleReaction(claimId, kind);
  revalidatePath(`/c/${claimId}`);
  return r;
}

export async function toggleWatchAction(claimId: string) {
  const r = await toggleWatch(claimId);
  revalidatePath(`/c/${claimId}`);
  return r;
}

export async function recordViewAction(claimId: string) {
  await recordView(claimId);
}

export async function markNotificationsReadAction() {
  await markAllNotificationsRead();
  revalidatePath("/notifications");
}

export async function createCommentAction(claimId: string, body: string) {
  if (!body.trim()) throw new Error("Empty comment");
  const c = await createComment(claimId, body);
  revalidatePath(`/c/${claimId}`);
  return c;
}

export async function castVoteAction(
  claimId: string,
  verdict: (typeof VOTE_VERDICTS)[number],
  evidence_url?: string,
) {
  const r = await castVote(claimId, verdict, evidence_url ?? null);
  revalidatePath(`/c/${claimId}`);
  revalidatePath("/feed");
  return r;
}

export async function toggleFollowAction(targetId: string) {
  const r = await toggleFollow(targetId);
  revalidatePath("/feed");
  return r;
}

const profileSchema = z.object({
  display_name: z.string().min(1).max(40).optional(),
  handle: z
    .string()
    .min(2)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
  bio: z.string().max(280).optional(),
  college: z.string().max(80).optional(),
});

export async function updateProfileAction(input: z.input<typeof profileSchema>) {
  const patch = profileSchema.parse(input);
  const p = await updateCurrentProfile(patch);
  revalidatePath("/me");
  revalidatePath(`/u/${p.handle}`);
  return p;
}
