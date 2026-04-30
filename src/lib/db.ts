// Unified server-side data access. Currently routes everything through the
// in-memory demo store; when Supabase env vars are present and demo mode
// is off, the same exported functions can be swapped to talk to Supabase
// (the migration is applied via supabase/migrations/0001_init.sql).

import { randomUUID } from "node:crypto";
import { getStore } from "./demo/store";
import type {
  Claim,
  ClaimWithAuthor,
  Comment,
  CommentWithAuthor,
  DailyPrompt,
  FeedPage,
  LeaderboardRow,
  Notification,
  Profile,
  ReactionKind,
  Vote,
} from "./types";
import { wilsonLowerBound } from "./reputation";
import {
  PAGE_SIZE,
  REACTIONS,
  type ClaimType,
  type FeedTab,
  type VoteVerdict,
} from "./constants";

// ---------- profiles ----------

export async function getCurrentProfile(): Promise<Profile | null> {
  const s = getStore();
  return s.profiles.get(s.currentUserId) ?? null;
}

export async function getProfileByHandle(handle: string): Promise<Profile | null> {
  const s = getStore();
  for (const p of s.profiles.values()) {
    if (p.handle.toLowerCase() === handle.toLowerCase()) return p;
  }
  return null;
}

export async function getProfileById(id: string): Promise<Profile | null> {
  const s = getStore();
  return s.profiles.get(id) ?? null;
}

export async function updateCurrentProfile(
  patch: Partial<Profile>,
): Promise<Profile> {
  const s = getStore();
  const current = s.profiles.get(s.currentUserId);
  if (!current) throw new Error("No current profile");
  const next: Profile = { ...current, ...patch, id: current.id };
  s.profiles.set(current.id, next);
  return next;
}

// ---------- claims ----------

function authorPick(p: Profile): ClaimWithAuthor["author"] {
  return {
    id: p.id,
    handle: p.handle,
    display_name: p.display_name,
    avatar_url: p.avatar_url,
    college: p.college,
    resolved_count: p.resolved_count,
    correct_count: p.correct_count,
  };
}

function decorate(claim: Claim, viewerId: string): ClaimWithAuthor {
  const s = getStore();
  const author = s.profiles.get(claim.author_id)!;
  const cheers = s.cheers.get(claim.id);
  const viewer_cheered = cheers?.has(viewerId) ?? false;
  const vote = s.votes.find(
    (v) => v.claim_id === claim.id && v.voter_id === viewerId,
  );

  const reactionsMap = s.reactions.get(claim.id);
  const reactions: Claim["reactions"] = {
    cheer: reactionsMap?.get("cheer")?.size ?? claim.reactions.cheer,
    fire: reactionsMap?.get("fire")?.size ?? claim.reactions.fire,
    brain: reactionsMap?.get("brain")?.size ?? claim.reactions.brain,
    eyes: reactionsMap?.get("eyes")?.size ?? claim.reactions.eyes,
  };
  const viewer_reactions: ReactionKind[] = [];
  if (reactionsMap) {
    for (const [k, set] of reactionsMap.entries()) {
      if (set.has(viewerId)) viewer_reactions.push(k);
    }
  }
  const viewer_watching =
    s.watches.get(viewerId)?.has(claim.id) ?? false;

  return {
    ...claim,
    cheers_count: cheers?.size ?? claim.cheers_count,
    reactions,
    author: authorPick(author),
    viewer_cheered,
    viewer_voted: vote ? vote.verdict : null,
    viewer_reactions,
    viewer_watching,
  };
}

function ageHours(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / 3_600_000;
}

function hotScore(c: Claim): number {
  // HN-ish: blend cheers + comments with light gravity.
  const interactions = c.cheers_count + c.comments_count * 2;
  return (interactions + 1) / Math.pow(ageHours(c.created_at) + 2, 1.5);
}

function trendingScore(c: Claim): number {
  // Engagement velocity: views + comments + reactions, normalized for age.
  const reacted = c.reactions
    ? c.reactions.cheer +
      c.reactions.fire * 1.5 +
      c.reactions.brain * 2 +
      c.reactions.eyes * 0.5
    : c.cheers_count;
  const engaged = c.views_count * 0.05 + c.comments_count * 3 + reacted;
  // Steeper gravity than hot — favors very recent acceleration.
  return engaged / Math.pow(ageHours(c.created_at) + 2, 2);
}

export type ListClaimsOptions = {
  tab?: FeedTab;
  category?: string;
  authorId?: string;
  limit?: number;
  /** ISO timestamp — only return claims sorted before/after this cursor. */
  cursor?: string | null;
};

function rankFor(tab: FeedTab | undefined, c: Claim): number {
  switch (tab) {
    case "trending":
      return trendingScore(c);
    case "hot":
      return hotScore(c);
    case "new":
      return new Date(c.created_at).getTime();
    case "closing-soon":
      // Smaller resolve_by sorts first → invert for descending sort.
      return -new Date(c.resolve_by).getTime();
    case "following":
      return new Date(c.created_at).getTime();
    default:
      return hotScore(c);
  }
}

export async function listClaims(
  opts: ListClaimsOptions = {},
): Promise<FeedPage> {
  const s = getStore();
  const viewerId = s.currentUserId;
  let arr = Array.from(s.claims.values());

  if (opts.category) arr = arr.filter((c) => c.category === opts.category);
  if (opts.authorId) arr = arr.filter((c) => c.author_id === opts.authorId);

  if (opts.tab === "closing-soon") {
    arr = arr.filter((c) => c.status === "open");
  }
  if (opts.tab === "following") {
    const follows = s.follows.get(viewerId) ?? new Set<string>();
    arr = arr.filter(
      (c) => follows.has(c.author_id) || c.author_id === viewerId,
    );
  }

  // Compute a sort key per item then sort descending.
  const tab = opts.tab ?? "hot";
  const keyed = arr
    .map((c) => ({ c, k: rankFor(tab, c) }))
    .sort((a, b) => b.k - a.k);

  // Cursor: numeric sort key encoded as string. Cursor includes id to break ties.
  let start = 0;
  if (opts.cursor) {
    const idx = keyed.findIndex(
      ({ c, k }) => `${k}|${c.id}` === opts.cursor,
    );
    if (idx >= 0) start = idx + 1;
  }
  const limit = opts.limit ?? PAGE_SIZE;
  const slice = keyed.slice(start, start + limit);
  const next =
    start + limit < keyed.length
      ? `${slice[slice.length - 1]!.k}|${slice[slice.length - 1]!.c.id}`
      : null;

  return {
    items: slice.map(({ c }) => decorate(c, viewerId)),
    next_cursor: next,
  };
}

export async function getClaim(id: string): Promise<ClaimWithAuthor | null> {
  const s = getStore();
  const c = s.claims.get(id);
  if (!c) return null;
  return decorate(c, s.currentUserId);
}

export async function recordView(claimId: string): Promise<void> {
  const s = getStore();
  const claim = s.claims.get(claimId);
  if (!claim) return;
  let set = s.views.get(claimId);
  if (!set) {
    set = new Set();
    s.views.set(claimId, set);
  }
  if (!set.has(s.currentUserId)) {
    set.add(s.currentUserId);
    claim.views_count += 1;
  }
}

export type CreateClaimInput = {
  type: ClaimType;
  title: string;
  body?: string;
  category: string;
  evidence_url?: string;
  resolve_by: string;
};

export async function createClaim(input: CreateClaimInput): Promise<Claim> {
  const s = getStore();
  const now = new Date().toISOString();
  const claim: Claim = {
    id: `c_${randomUUID().slice(0, 8)}`,
    author_id: s.currentUserId,
    type: input.type,
    title: input.title.trim(),
    body: input.body?.trim() || null,
    category: input.category as Claim["category"],
    evidence_url: input.evidence_url?.trim() || null,
    resolve_by: input.resolve_by,
    status: "open",
    created_at: now,
    updated_at: now,
    votes_true: 0,
    votes_false: 0,
    votes_unclear: 0,
    comments_count: 0,
    cheers_count: 0,
    views_count: 0,
    watchers_count: 0,
    reactions: { cheer: 0, fire: 0, brain: 0, eyes: 0 },
  };
  s.claims.set(claim.id, claim);
  // Push notification to followers.
  const followers = profilesFollowing(s.currentUserId);
  for (const fid of followers) {
    s.notifications.unshift({
      id: `n_${randomUUID().slice(0, 6)}`,
      user_id: fid,
      kind: "follow",
      actor_id: s.currentUserId,
      claim_id: claim.id,
      body: `${s.profiles.get(s.currentUserId)?.display_name ?? "Someone"} posted a new ${input.type}`,
      read: false,
      created_at: now,
    });
  }
  return claim;
}

function profilesFollowing(targetId: string): string[] {
  const s = getStore();
  const out: string[] = [];
  for (const [follower, set] of s.follows.entries()) {
    if (set.has(targetId)) out.push(follower);
  }
  return out;
}

// ---------- reactions (incl. legacy cheer) ----------

export async function toggleReaction(
  claimId: string,
  kind: ReactionKind,
): Promise<{ on: boolean; counts: Claim["reactions"] }> {
  const s = getStore();
  const claim = s.claims.get(claimId);
  if (!claim) throw new Error("Claim not found");
  let map = s.reactions.get(claimId);
  if (!map) {
    map = new Map();
    s.reactions.set(claimId, map);
    // backfill from claim.reactions counts (anonymous)
  }
  let set = map.get(kind);
  if (!set) {
    set = new Set();
    map.set(kind, set);
  }
  let on: boolean;
  if (set.has(s.currentUserId)) {
    set.delete(s.currentUserId);
    on = false;
  } else {
    set.add(s.currentUserId);
    on = true;
  }
  // Maintain claim cached counts for sort/scoring without per-user lookup.
  const counts: Claim["reactions"] = { ...claim.reactions };
  for (const r of REACTIONS) {
    const live = map.get(r.kind)?.size;
    if (typeof live === "number") {
      // Diff vs original baseline so scores still reflect legacy seed counts.
      counts[r.kind] = (claim.reactions[r.kind] ?? 0) + (on && r.kind === kind ? 1 : 0);
      counts[r.kind] = Math.max(0, counts[r.kind]);
    }
  }
  // Simpler approach: just store the set size as the count.
  for (const r of REACTIONS) {
    const live = map.get(r.kind);
    counts[r.kind] = (live?.size ?? 0) + (claim.reactions[r.kind] ?? 0);
  }
  // Mirror cheer count on the claim row to keep older UI bits coherent.
  if (kind === "cheer") {
    let cheers = s.cheers.get(claimId);
    if (!cheers) {
      cheers = new Set();
      s.cheers.set(claimId, cheers);
    }
    if (on) cheers.add(s.currentUserId);
    else cheers.delete(s.currentUserId);
    claim.cheers_count = cheers.size + (claim.reactions.cheer ?? 0);
  }
  claim.reactions = counts;
  return { on, counts };
}

export async function toggleCheer(
  claimId: string,
): Promise<{ cheered: boolean; count: number }> {
  const r = await toggleReaction(claimId, "cheer");
  return { cheered: r.on, count: r.counts.cheer };
}

// ---------- watches ----------

export async function toggleWatch(
  claimId: string,
): Promise<{ watching: boolean }> {
  const s = getStore();
  const claim = s.claims.get(claimId);
  if (!claim) throw new Error("Claim not found");
  let set = s.watches.get(s.currentUserId);
  if (!set) {
    set = new Set();
    s.watches.set(s.currentUserId, set);
  }
  let watching: boolean;
  if (set.has(claimId)) {
    set.delete(claimId);
    claim.watchers_count = Math.max(0, claim.watchers_count - 1);
    watching = false;
  } else {
    set.add(claimId);
    claim.watchers_count += 1;
    watching = true;
  }
  return { watching };
}

// ---------- comments ----------

export async function listComments(
  claimId: string,
): Promise<CommentWithAuthor[]> {
  const s = getStore();
  return s.comments
    .filter((c) => c.claim_id === claimId)
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    )
    .map((c) => {
      const author = s.profiles.get(c.author_id)!;
      return {
        ...c,
        author: {
          id: author.id,
          handle: author.handle,
          display_name: author.display_name,
          avatar_url: author.avatar_url,
        },
      };
    });
}

export async function createComment(
  claimId: string,
  body: string,
): Promise<Comment> {
  const s = getStore();
  const claim = s.claims.get(claimId);
  if (!claim) throw new Error("Claim not found");
  const c: Comment = {
    id: `cm_${randomUUID().slice(0, 8)}`,
    claim_id: claimId,
    author_id: s.currentUserId,
    body: body.trim(),
    created_at: new Date().toISOString(),
  };
  s.comments.push(c);
  claim.comments_count = s.comments.filter(
    (x) => x.claim_id === claimId,
  ).length;
  // Notify the author + watchers.
  const recipients = new Set<string>([
    claim.author_id,
    ...(profilesWatching(claimId) || []),
  ]);
  recipients.delete(s.currentUserId);
  for (const uid of recipients) {
    s.notifications.unshift({
      id: `n_${randomUUID().slice(0, 6)}`,
      user_id: uid,
      kind: "comment",
      actor_id: s.currentUserId,
      claim_id: claimId,
      body: `${s.profiles.get(s.currentUserId)?.display_name ?? "Someone"} commented on a call`,
      read: false,
      created_at: c.created_at,
    });
  }
  return c;
}

function profilesWatching(claimId: string): string[] {
  const s = getStore();
  const out: string[] = [];
  for (const [uid, set] of s.watches.entries()) {
    if (set.has(claimId)) out.push(uid);
  }
  return out;
}

// ---------- votes / resolution ----------

export async function castVote(
  claimId: string,
  verdict: VoteVerdict,
  evidence_url?: string | null,
): Promise<{ claim: Claim }> {
  const s = getStore();
  const claim = s.claims.get(claimId);
  if (!claim) throw new Error("Claim not found");

  s.votes = s.votes.filter(
    (v) => !(v.claim_id === claimId && v.voter_id === s.currentUserId),
  );
  const vote: Vote = {
    id: `v_${randomUUID().slice(0, 8)}`,
    claim_id: claimId,
    voter_id: s.currentUserId,
    verdict,
    evidence_url: evidence_url ?? null,
    comment: null,
    created_at: new Date().toISOString(),
  };
  s.votes.push(vote);

  const all = s.votes.filter((v) => v.claim_id === claimId);
  claim.votes_true = all.filter((v) => v.verdict === "true").length;
  claim.votes_false = all.filter((v) => v.verdict === "false").length;
  claim.votes_unclear = all.filter((v) => v.verdict === "unclear").length;
  claim.updated_at = new Date().toISOString();

  const past = new Date(claim.resolve_by).getTime() < Date.now();
  const decisive = claim.votes_true + claim.votes_false;
  if (past && decisive >= 3) {
    if (claim.votes_true > claim.votes_false) {
      if (claim.status !== "resolved_true") {
        claim.status = "resolved_true";
        const author = s.profiles.get(claim.author_id);
        if (author) {
          author.resolved_count += 1;
          author.correct_count += 1;
          author.streak += 1;
        }
        notifyResolution(claim, "resolved_true");
      }
    } else if (claim.votes_false > claim.votes_true) {
      if (claim.status !== "resolved_false") {
        claim.status = "resolved_false";
        const author = s.profiles.get(claim.author_id);
        if (author) {
          author.resolved_count += 1;
          author.streak = 0;
        }
        notifyResolution(claim, "resolved_false");
      }
    }
  }
  // Notify the author that a vote was cast.
  if (claim.author_id !== s.currentUserId) {
    s.notifications.unshift({
      id: `n_${randomUUID().slice(0, 6)}`,
      user_id: claim.author_id,
      kind: "vote",
      actor_id: s.currentUserId,
      claim_id: claimId,
      body: `${s.profiles.get(s.currentUserId)?.display_name ?? "Someone"} voted "${verdict}" on your call`,
      read: false,
      created_at: vote.created_at,
    });
  }
  return { claim };
}

function notifyResolution(
  claim: Claim,
  kind: "resolved_true" | "resolved_false",
) {
  const s = getStore();
  const recipients = new Set<string>([
    claim.author_id,
    ...profilesWatching(claim.id),
  ]);
  for (const uid of recipients) {
    s.notifications.unshift({
      id: `n_${randomUUID().slice(0, 6)}`,
      user_id: uid,
      kind,
      actor_id: null,
      claim_id: claim.id,
      body:
        uid === claim.author_id
          ? kind === "resolved_true"
            ? "Your call resolved TRUE — record updated."
            : "Your call resolved FALSE — keep going."
          : `A call you're watching resolved ${kind === "resolved_true" ? "TRUE" : "FALSE"}.`,
      read: false,
      created_at: new Date().toISOString(),
    });
  }
}

// ---------- follows ----------

export async function toggleFollow(
  targetId: string,
): Promise<{ following: boolean }> {
  const s = getStore();
  if (targetId === s.currentUserId) return { following: false };
  let set = s.follows.get(s.currentUserId);
  if (!set) {
    set = new Set();
    s.follows.set(s.currentUserId, set);
  }
  const target = s.profiles.get(targetId);
  const me = s.profiles.get(s.currentUserId);
  let following: boolean;
  if (set.has(targetId)) {
    set.delete(targetId);
    if (target) target.followers_count = Math.max(0, target.followers_count - 1);
    if (me) me.following_count = Math.max(0, me.following_count - 1);
    following = false;
  } else {
    set.add(targetId);
    if (target) target.followers_count += 1;
    if (me) me.following_count += 1;
    following = true;
    if (target) {
      s.notifications.unshift({
        id: `n_${randomUUID().slice(0, 6)}`,
        user_id: target.id,
        kind: "follow",
        actor_id: s.currentUserId,
        claim_id: null,
        body: `${me?.display_name ?? "Someone"} followed you`,
        read: false,
        created_at: new Date().toISOString(),
      });
    }
  }
  return { following };
}

export async function isFollowing(targetId: string): Promise<boolean> {
  const s = getStore();
  return s.follows.get(s.currentUserId)?.has(targetId) ?? false;
}

// ---------- leaderboards ----------

export async function leaderboard(
  opts: {
    scope?: "global" | "college";
    college?: string | null;
    category?: string;
    limit?: number;
  } = {},
): Promise<LeaderboardRow[]> {
  const s = getStore();
  let profiles = Array.from(s.profiles.values()).filter(
    (p) => p.resolved_count > 0,
  );
  if (opts.scope === "college" && opts.college) {
    profiles = profiles.filter((p) => p.college === opts.college);
  }
  const rows = profiles
    .map((p) => ({
      profile_id: p.id,
      handle: p.handle,
      display_name: p.display_name,
      avatar_url: p.avatar_url,
      college: p.college,
      resolved_count: p.resolved_count,
      correct_count: p.correct_count,
      accuracy: p.resolved_count > 0 ? p.correct_count / p.resolved_count : 0,
      streak: p.streak,
      _score: wilsonLowerBound(p.correct_count, p.resolved_count),
    }))
    .sort((a, b) => b._score - a._score);
  const limited = (opts.limit ? rows.slice(0, opts.limit) : rows).map(
    (r, i): LeaderboardRow => {
      const { _score, ...rest } = r;
      void _score;
      return { ...rest, rank: i + 1 };
    },
  );
  return limited;
}

// ---------- meta ----------

export async function listColleges(): Promise<string[]> {
  const s = getStore();
  const set = new Set<string>();
  for (const p of s.profiles.values()) if (p.college) set.add(p.college);
  return Array.from(set).sort();
}

// ---------- notifications ----------

export async function listNotifications(
  limit = 30,
): Promise<Notification[]> {
  const s = getStore();
  return s.notifications
    .filter((n) => n.user_id === s.currentUserId)
    .slice(0, limit);
}

export async function unreadNotificationsCount(): Promise<number> {
  const s = getStore();
  return s.notifications.filter(
    (n) => n.user_id === s.currentUserId && !n.read,
  ).length;
}

export async function markAllNotificationsRead(): Promise<void> {
  const s = getStore();
  for (const n of s.notifications) {
    if (n.user_id === s.currentUserId) n.read = true;
  }
}

// ---------- daily prompt ----------

export async function getTodaysPrompt(): Promise<DailyPrompt | null> {
  const s = getStore();
  const today = new Date().toISOString().slice(0, 10);
  const found = s.daily_prompts.find((p) => p.date === today);
  return found ?? s.daily_prompts[0] ?? null;
}

// ---------- search ----------

export async function searchClaims(q: string, limit = 20): Promise<ClaimWithAuthor[]> {
  const s = getStore();
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  const out: { c: Claim; score: number }[] = [];
  for (const c of s.claims.values()) {
    const hay = `${c.title} ${c.body ?? ""}`.toLowerCase();
    let score = 0;
    if (c.title.toLowerCase().includes(needle)) score += 5;
    if (hay.includes(needle)) score += 1;
    // Word-boundary bonus
    if (new RegExp(`\\b${escapeRegex(needle)}\\b`, "i").test(hay)) score += 2;
    if (score > 0) out.push({ c, score });
  }
  out.sort((a, b) => b.score - a.score || hotScore(b.c) - hotScore(a.c));
  return out.slice(0, limit).map(({ c }) => decorate(c, s.currentUserId));
}

export async function searchProfiles(q: string, limit = 8): Promise<Profile[]> {
  const s = getStore();
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  const out: Profile[] = [];
  for (const p of s.profiles.values()) {
    if (
      p.handle.toLowerCase().includes(needle) ||
      p.display_name.toLowerCase().includes(needle)
    ) {
      out.push(p);
    }
  }
  return out.slice(0, limit);
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
