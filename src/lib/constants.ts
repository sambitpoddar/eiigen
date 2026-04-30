export const APP_NAME = "eiign";
export const APP_TAGLINE = "Where your track record begins.";
export const APP_DESCRIPTION =
  "The first social network built on verified human judgment.";

export const CLAIM_TYPES = ["prediction", "commitment", "recommendation"] as const;
export type ClaimType = (typeof CLAIM_TYPES)[number];

export const CLAIM_TYPE_LABEL: Record<ClaimType, string> = {
  prediction: "Prediction",
  commitment: "Commitment",
  recommendation: "Recommendation",
};

export const CLAIM_TYPE_VERB: Record<ClaimType, string> = {
  prediction: "predicts",
  commitment: "commits to",
  recommendation: "recommends",
};

export const CLAIM_TYPE_DESCRIPTION: Record<ClaimType, string> = {
  prediction: "A claim about a future outcome that can be checked.",
  commitment: "Something you publicly promise to do by a date.",
  recommendation: "Something you stand behind for others to use.",
};

export const CATEGORIES = [
  { id: "tech", label: "Tech", emoji: "💻" },
  { id: "startups", label: "Startups", emoji: "🚀" },
  { id: "career", label: "Career", emoji: "🎯" },
  { id: "finance", label: "Finance", emoji: "📈" },
  { id: "sports", label: "Sports", emoji: "🏆" },
  { id: "politics", label: "Politics", emoji: "🗳️" },
  { id: "science", label: "Science", emoji: "🔬" },
  { id: "culture", label: "Culture", emoji: "🎬" },
  { id: "campus", label: "Campus", emoji: "🎓" },
  { id: "personal", label: "Personal", emoji: "🌱" },
  { id: "other", label: "Other", emoji: "✨" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const RESOLUTION_STATUSES = [
  "open",
  "resolving",
  "resolved_true",
  "resolved_false",
  "resolved_partial",
  "expired",
  "cancelled",
] as const;
export type ResolutionStatus = (typeof RESOLUTION_STATUSES)[number];

export const VOTE_VERDICTS = ["true", "false", "unclear"] as const;
export type VoteVerdict = (typeof VOTE_VERDICTS)[number];

export const QUORUM = 3; // minimum votes to resolve
export const MIN_RESOLVED_FOR_BADGE = {
  bronze: 10,
  silver: 50,
  gold: 200,
} as const;

export const FEED_TABS = [
  "trending",
  "hot",
  "new",
  "closing-soon",
  "following",
] as const;
export type FeedTab = (typeof FEED_TABS)[number];

export const FEED_TAB_LABEL: Record<FeedTab, string> = {
  trending: "Trending",
  hot: "Hot",
  new: "New",
  "closing-soon": "Closing soon",
  following: "Following",
};

export const REACTIONS = [
  { kind: "cheer", emoji: "❤\uFE0F", label: "Cheer" },
  { kind: "fire", emoji: "\uD83D\uDD25", label: "Spicy take" },
  { kind: "brain", emoji: "\uD83E\uDDE0", label: "Calibrated" },
  { kind: "eyes", emoji: "\uD83D\uDC40", label: "Watching" },
] as const;

export const PAGE_SIZE = 12;
