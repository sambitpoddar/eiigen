// In-memory demo store. Seeded with example data, mutated in-process for
// the prototype. All state resets when the server restarts.
//
// IMPORTANT: this is intentionally simple. When real Supabase credentials
// are configured, db.ts will route to Supabase and this file is unused.

import type { Claim, Comment, Profile, Vote } from "@/lib/types";
import {
  seedClaims,
  seedComments,
  seedProfiles,
  seedVotes,
} from "./seed";

type DemoState = {
  profiles: Map<string, Profile>;
  claims: Map<string, Claim>;
  comments: Comment[];
  votes: Vote[];
  cheers: Map<string, Set<string>>; // claim_id -> set of user_ids
  follows: Map<string, Set<string>>; // follower_id -> set of followee_ids
  currentUserId: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __ORIGIN_DEMO__: DemoState | undefined;
}

function init(): DemoState {
  const state: DemoState = {
    profiles: new Map(seedProfiles.map((p) => [p.id, { ...p }])),
    claims: new Map(seedClaims.map((c) => [c.id, { ...c }])),
    comments: seedComments.map((c) => ({ ...c })),
    votes: seedVotes.map((v) => ({ ...v })),
    cheers: new Map(),
    follows: new Map([
      ["u_you", new Set(["u_amelia", "u_jin"])],
    ]),
    currentUserId: "u_you",
  };
  return state;
}

export function getStore(): DemoState {
  if (!globalThis.__ORIGIN_DEMO__) {
    globalThis.__ORIGIN_DEMO__ = init();
  }
  return globalThis.__ORIGIN_DEMO__;
}

export function resetStore(): void {
  globalThis.__ORIGIN_DEMO__ = init();
}
