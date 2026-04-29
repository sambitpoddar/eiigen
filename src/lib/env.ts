// Centralized env detection so the app gracefully degrades to demo/mock mode
// when Supabase or Upstash credentials are missing.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const UPSTASH_REDIS_REST_URL = process.env.UPSTASH_REDIS_REST_URL;
export const UPSTASH_REDIS_REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

export const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const HAS_UPSTASH = Boolean(
  UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN,
);

// Demo mode: when Supabase isn't configured, we run on an in-memory mock
// store with seed data so the prototype is fully clickable without any
// backend setup. Set NEXT_PUBLIC_DEMO_MODE=true to force demo even when
// Supabase env is present (useful for previews).
export const DEMO_MODE =
  !HAS_SUPABASE || process.env.NEXT_PUBLIC_DEMO_MODE === "true";
