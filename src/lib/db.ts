// Unified server-side data access. In demo mode, reads/writes go to the
// in-memory store. With Supabase configured, this file should be expanded
// to delegate to the Supabase client; for v1 we keep the same interface so
// the UI doesn't change.

import { randomUUID } from "node:crypto";
import { DEMO_MODE } from "./env";
import { getStore } from "./demo/store";
import type {
  Claim,
  ClaimWithAuthor,
  Comment,
  CommentWithAuthor,
  LeaderboardRow,
  Profile,
  Vote,
} from "./types";
import { wilsonLowerBound } from "./reputation";
import type { ClaimType, FeedTab, VoteVerdict } from "./constants";

function ensureDemo() {
  if (!DEMO_MODE) {
    // For v1, we always use the demo store regardless. When wiring real
    // Supabase, branch here. We expose this guard so the call site can
    // make different choices later without breaking.
  }
}

// ---------- profiles ----------

export async function getCurrentProfile(): Promise<Profile | null> {
  ensureDemo();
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

export async function updateCurrentProfile(patch: Partial<Profile>): Promise<Profile> {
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
  return {
    ...claim,
    cheers_count: cheers?.size ?? claim.cheers_count,
    author: authorPick(author),
    viewer_cheered,
    viewer_voted: vote ? vote.verdict : null,
  };
}

function hotScore(c: Claim): number {
  // Simple Hacker-News-ish ranking blended with cheers and recency.
  const ageHours = (Date.now() - new Date(c.created_at).getTime()) / 3_600_000;
  const interactions = c.cheers_count + c.comments_count * 2;
  return (interactions + 1) / Math.pow(ageHours + 2, 1.5);
}

export type ListClaimsOptions = {
  tab?: FeedTab;
  category?: string;
  authorId?: string;
  limit?: number;
};

export async function listClaims(
  opts: ListClaimsOptions = {},
): Promise<ClaimWithAuthor[]> {
  const s = getStore();
  const viewerId = s.currentUserId;
  let arr = Array.from(s.claims.values());

  if (opts.category) {
    arr = arr.filter((c) => c.category === opts.category);
  }
  if (opts.authorId) {
    arr = arr.filter((c) => c.author_id === opts.authorId);
  }

  switch (opts.tab) {
    case "new":
      arr.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
      break;
    case "closing-soon":
      arr = arr.filter((c) => c.status === "open");
      arr.sort(
        (a, b) =>
          new Date(a.resolve_by).getTime() - new Date(b.resolve_by).getTime(),
      );
      break;
    case "following": {
      const follows = s.follows.get(viewerId) ?? new Set<string>();
      arr = arr.filter(
        (c) => follows.has(c.author_id) || c.author_id === viewerId,
      );
      arr.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
      break;
    }
    case "hot":
    default:
      arr.sort((a, b) => hotScore(b) - hotScore(a));
      break;
  }

  if (opts.limit) arr = arr.slice(0, opts.limit);
  return arr.map((c) => decorate(c, viewerId));
}

export async function getClaim(id: string): Promise<ClaimWithAuthor | null> {
  const s = getStore();
  const c = s.claims.get(id);
  if (!c) return null;
  return decorate(c, s.currentUserId);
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
  };
  s.claims.set(claim.id, claim);
  return claim;
}

// ---------- cheers ----------

export async function toggleCheer(claimId: string): Promise<{ cheered: boolean; count: number }> {
  const s = getStore();
  const claim = s.claims.get(claimId);
  if (!claim) throw new Error("Claim not found");
  let set = s.cheers.get(claimId);
  if (!set) {
    set = new Set<string>();
    s.cheers.set(claimId, set);
  }
  let cheered: boolean;
  if (set.has(s.currentUserId)) {
    set.delete(s.currentUserId);
    cheered = false;
  } else {
    set.add(s.currentUserId);
    cheered = true;
  }
  claim.cheers_count = set.size;
  return { cheered, count: set.size };
}

// ---------- comments ----------

export async function listComments(claimId: string): Promise<CommentWithAuthor[]> {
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
  claim.comments_count = s.comments.filter((x) => x.claim_id === claimId).length;
  return c;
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

  // Replace any prior vote by this user.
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

  // Recount.
  const all = s.votes.filter((v) => v.claim_id === claimId);
  claim.votes_true = all.filter((v) => v.verdict === "true").length;
  claim.votes_false = all.filter((v) => v.verdict === "false").length;
  claim.votes_unclear = all.filter((v) => v.verdict === "unclear").length;
  claim.updated_at = new Date().toISOString();

  // Auto-resolve when past resolve_by + quorum.
  const past = new Date(claim.resolve_by).getTime() < Date.now();
  const totalDecisive = claim.votes_true + claim.votes_false;
  if (past && totalDecisive >= 3) {
    if (claim.votes_true > claim.votes_false) {
      if (claim.status !== "resolved_true") {
        claim.status = "resolved_true";
        // bump author
        const author = s.profiles.get(claim.author_id);
        if (author) {
          author.resolved_count += 1;
          author.correct_count += 1;
          author.streak += 1;
        }
      }
    } else if (claim.votes_false > claim.votes_true) {
      if (claim.status !== "resolved_false") {
        claim.status = "resolved_false";
        const author = s.profiles.get(claim.author_id);
        if (author) {
          author.resolved_count += 1;
          author.streak = 0;
        }
      }
    }
  }

  return { claim };
}

// ---------- follows ----------

export async function toggleFollow(targetId: string): Promise<{ following: boolean }> {
  const s = getStore();
  if (targetId === s.currentUserId) return { following: false };
  let set = s.follows.get(s.currentUserId);
  if (!set) {
    set = new Set<string>();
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
  }
  return { following };
}

export async function isFollowing(targetId: string): Promise<boolean> {
  const s = getStore();
  return s.follows.get(s.currentUserId)?.has(targetId) ?? false;
}

// ---------- leaderboards ----------

export async function leaderboard(opts: {
  scope?: "global" | "college";
  college?: string | null;
  category?: string;
  limit?: number;
} = {}): Promise<LeaderboardRow[]> {
  const s = getStore();
  let profiles = Array.from(s.profiles.values()).filter(
    (p) => p.resolved_count > 0,
  );
  if (opts.scope === "college" && opts.college) {
    profiles = profiles.filter((p) => p.college === opts.college);
  }
  const rows: Omit<LeaderboardRow, "rank">[] = profiles.map((p) => {
    const acc = p.resolved_count > 0 ? p.correct_count / p.resolved_count : 0;
    const score = wilsonLowerBound(p.correct_count, p.resolved_count);
    return {
      profile_id: p.id,
      handle: p.handle,
      display_name: p.display_name,
      avatar_url: p.avatar_url,
      college: p.college,
      resolved_count: p.resolved_count,
      correct_count: p.correct_count,
      accuracy: acc,
      streak: p.streak,
      // Sort key smuggled into accuracy for stable ordering when tied.
      _score: score,
    } as Omit<LeaderboardRow, "rank"> & { _score: number };
  });
  rows.sort((a, b) => {
    const sa = (a as Omit<LeaderboardRow, "rank"> & { _score: number })._score;
    const sb = (b as Omit<LeaderboardRow, "rank"> & { _score: number })._score;
    return sb - sa;
  });
  const limited = (opts.limit ? rows.slice(0, opts.limit) : rows).map(
    (r, i): LeaderboardRow => {
      const { _score, ...rest } = r as Omit<LeaderboardRow, "rank"> & { _score: number };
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
