import { NextResponse } from "next/server";
import { listClaims } from "@/lib/db";
import { FEED_TABS, PAGE_SIZE, type FeedTab } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const rawTab = url.searchParams.get("tab") ?? "hot";
  const tab: FeedTab = (FEED_TABS as readonly string[]).includes(rawTab)
    ? (rawTab as FeedTab)
    : "hot";
  const cursor = url.searchParams.get("cursor");
  const category = url.searchParams.get("category") || undefined;
  const limit = Number(url.searchParams.get("limit") ?? PAGE_SIZE);

  const page = await listClaims({ tab, cursor, category, limit });
  return NextResponse.json(page, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
