import { LiveSearch } from "@/components/search/live-search";

export const dynamic = "force-dynamic";
export const metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  return <LiveSearch initialQ={sp.q ?? ""} />;
}
