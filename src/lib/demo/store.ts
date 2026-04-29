// In-memory demo store. Seeded with example data, mutated in-process for
// the prototype. All state resets when the server restarts.
//
// IMPORTANT: this is intentionally simple. When real Supabase credentials
// are configured, db.ts will route to Supabase and this file is unused.

import type {
  Claim,
  Comment,
  DailyPrompt,
  Notification,
  Profile,
  ReactionKind,
  Vote,
} from "@/lib/types";
import {
  seedClaims,
  seedComments,
  seedProfiles,
  seedVotes,
  seedDailyPrompts,
  seedNotifications,
} from "./seed";

type DemoState = {
  profiles: Map<string, Profile>;
  claims: Map<string, Claim>;
  comments: Comment[];
  votes: Vote[];
  cheers: Map<string, Set<string>>; // claim_id -> set of user_ids
  reactions: Map<string, Map<ReactionKind, Set<string>>>; // claim_id -> kind -> users
  follows: Map<string, Set<string>>; // follower_id -> set of followee_ids
  watches: Map<string, Set<string>>; // user_id -> set of claim_ids
  views: Map<string, Set<string>>; // claim_id -> set of viewer_ids (uniques)
  notifications: Notification[];
  daily_prompts: DailyPrompt[];
  currentUserId: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __EIIGN_DEMO__: DemoState | undefined;
}

function init(): DemoState {
  const state: DemoState = {
    profiles: new Map(seedProfiles.map((p) => [p.id, { ...p }])),
    claims: new Map(
      seedClaims.map((c) => [
        c.id,
        {
          ...c,
          views_count: c.views_count ?? Math.floor(Math.random() * 200) + 30,
          watchers_count: c.watchers_count ?? Math.floor(Math.random() * 8),
          reactions: c.reactions ?? { cheer: c.cheers_count, fire: 0, brain: 0, eyes: 0 },
        },
      ]),
    ),
    comments: seedComments.map((c) => ({ ...c })),
    votes: seedVotes.map((v) => ({ ...v })),
    cheers: new Map(),
    reactions: new Map(),
    follows: new Map([["u_you", new Set(["u_amelia", "u_jin"])]]),
    watches: new Map([["u_you", new Set(["c_2"])]]),
    views: new Map(),
    notifications: seedNotifications.map((n) => ({ ...n })),
    daily_prompts: seedDailyPrompts.map((p) => ({ ...p })),
    currentUserId: "u_you",
  };
  return state;
}

export function getStore(): DemoState {
  if (!globalThis.__EIIGN_DEMO__) {
    globalThis.__EIIGN_DEMO__ = init();
  }
  return globalThis.__EIIGN_DEMO__;
}

export function resetStore(): void {
  globalThis.__EIIGN_DEMO__ = init();
}
