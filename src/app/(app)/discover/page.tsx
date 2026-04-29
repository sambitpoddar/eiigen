import Link from "next/link";
import { listClaims } from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";
import { ClaimCard } from "@/components/claim/claim-card";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Discover" };

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const category = CATEGORIES.find((c) => c.id === sp.category)?.id;
  const claims = (await listClaims({ tab: "trending", category, limit: 40 })).items;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Discover
        </h1>
        <p className="text-sm text-muted-foreground">
          Explore receipts by category. Hot calls, across the network.
        </p>
      </header>

      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link
          href="/discover"
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs",
            !category
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-card hover:bg-secondary",
          )}
        >
          All
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c.id}
            href={`/discover?category=${c.id}`}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs",
              category === c.id
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card hover:bg-secondary",
            )}
          >
            <span>{c.emoji}</span>
            {c.label}
          </Link>
        ))}
      </div>

      {claims.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Nothing in this category yet.
        </div>
      ) : (
        <div className="space-y-3">
          {claims.map((c) => (
            <ClaimCard key={c.id} claim={c} />
          ))}
        </div>
      )}
    </div>
  );
}
