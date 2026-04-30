import { redirect } from "next/navigation";
import { getCurrentProfile, listClaims } from "@/lib/db";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { TrackRecord } from "@/components/profile/track-record";
import { ClaimCard } from "@/components/claim/claim-card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "My receipts" };

export default async function MePage() {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  const claims = (await listClaims({ authorId: me.id, limit: 50 })).items;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            My receipts
          </h1>
          <p className="text-sm text-muted-foreground">
            Your public record and profile.
          </p>
        </div>
        <Button asChild className="rounded-full">
          <Link href="/new">
            <Plus className="mr-1 h-4 w-4" />
            New receipt
          </Link>
        </Button>
      </header>

      <TrackRecord profile={me} />

      <ProfileEditor profile={me} />

      <section>
        <h2 className="mb-3 font-heading text-lg font-semibold">Your receipts</h2>
        {claims.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            You haven&apos;t posted any receipts yet. Start with something you believe.
          </div>
        ) : (
          <div className="space-y-3">
            {claims.map((c) => (
              <ClaimCard key={c.id} claim={c} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
