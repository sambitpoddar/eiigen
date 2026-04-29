import { NextResponse } from "next/server";
import { searchClaims, searchProfiles } from "@/lib/db";
import { getCachedSearch, setCachedSearch } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  if (!q) {
    return NextResponse.json({ claims: [], profiles: [] });
  }

  const cached = await getCachedSearch(q);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "X-Cache": "HIT" },
    });
  }

  const [claims, profiles] = await Promise.all([
    searchClaims(q, 12),
    searchProfiles(q, 6),
  ]);
  const payload = { claims, profiles };
  // Cache short-term for popular queries.
  setCachedSearch(q, payload).catch(() => {});
  return NextResponse.json(payload, {
    headers: { "X-Cache": "MISS" },
  });
}
