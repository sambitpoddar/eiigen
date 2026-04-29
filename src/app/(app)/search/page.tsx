import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { listClaims } from "@/lib/db";
import { ClaimCard } from "@/components/claim/claim-card";

export const dynamic = "force-dynamic";
export const metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const q = (sp.q ?? "").trim().toLowerCase();
  const all = await listClaims({ tab: "new", limit: 200 });
  const results = q
    ? all.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          (c.body ?? "").toLowerCase().includes(q) ||
          c.author.display_name.toLowerCase().includes(q) ||
          c.author.handle.toLowerCase().includes(q),
      )
    : [];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 font-heading text-2xl font-semibold tracking-tight">
        Search
      </h1>
      <form action="/search" method="get">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            placeholder="Search receipts, people, topics…"
            className="pl-9"
            defaultValue={q}
            autoFocus
          />
        </div>
      </form>

      <div className="mt-6">
        {!q ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Type to search. Try &quot;GPT&quot;, &quot;NBA&quot;, or a handle.
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No matches for &quot;{q}&quot;.{" "}
            <Link href="/feed" className="underline">
              Back to feed
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs text-muted-foreground">
              {results.length} result{results.length === 1 ? "" : "s"}
            </div>
            {results.map((c) => (
              <ClaimCard key={c.id} claim={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
