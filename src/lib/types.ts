import type {
  CategoryId,
  ClaimType,
  ResolutionStatus,
  VoteVerdict,
} from "./constants";

export type Profile = {
  id: string;
  handle: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  college: string | null;
  created_at: string;
  // Cached / aggregated stats
  resolved_count: number;
  correct_count: number;
  followers_count: number;
  following_count: number;
  streak: number;
};

export type ReactionKind = "cheer" | "fire" | "brain" | "eyes";

export type Claim = {
  id: string;
  author_id: string;
  type: ClaimType;
  title: string;
  body: string | null;
  category: CategoryId;
  evidence_url: string | null;
  resolve_by: string; // ISO date
  status: ResolutionStatus;
  created_at: string;
  updated_at: string;
  // Cached counters
  votes_true: number;
  votes_false: number;
  votes_unclear: number;
  comments_count: number;
  cheers_count: number;
  views_count: number;
  watchers_count: number;
  reactions: Record<ReactionKind, number>;
};

export type ClaimWithAuthor = Claim & {
  author: Pick<
    Profile,
    | "id"
    | "handle"
    | "display_name"
    | "avatar_url"
    | "college"
    | "resolved_count"
    | "correct_count"
  >;
  viewer_voted?: VoteVerdict | null;
  viewer_cheered?: boolean;
  viewer_reactions?: ReactionKind[];
  viewer_watching?: boolean;
};

export type Vote = {
  id: string;
  claim_id: string;
  voter_id: string;
  verdict: VoteVerdict;
  evidence_url: string | null;
  comment: string | null;
  created_at: string;
};

export type Comment = {
  id: string;
  claim_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

export type CommentWithAuthor = Comment & {
  author: Pick<Profile, "id" | "handle" | "display_name" | "avatar_url">;
};

export type LeaderboardRow = {
  profile_id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  college: string | null;
  resolved_count: number;
  correct_count: number;
  accuracy: number; // 0..1
  streak: number;
  rank: number;
};

export type Notification = {
  id: string;
  user_id: string;
  kind:
    | "vote"
    | "comment"
    | "follow"
    | "resolved_true"
    | "resolved_false"
    | "watch_resolved"
    | "streak"
    | "trending";
  actor_id: string | null;
  claim_id: string | null;
  body: string;
  read: boolean;
  created_at: string;
};

export type DailyPrompt = {
  id: string;
  date: string; // YYYY-MM-DD
  body: string;
  category: CategoryId;
};

export type FeedPage = {
  items: ClaimWithAuthor[];
  next_cursor: string | null;
};
