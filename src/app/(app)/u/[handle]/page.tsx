import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ClaimCard } from "@/components/claim/claim-card";
import { FollowButton } from "@/components/profile/follow-button";
import { TrackRecord } from "@/components/profile/track-record";
import { ShareProfileButton } from "@/components/profile/share-profile";
import {
  getProfileByHandle,
  listClaims,
  isFollowing,
  getCurrentProfile,
} from "@/lib/db";
import { initials, relativeTime, compactNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const p = await getProfileByHandle(handle);
  if (!p) return { title: "Not found" };
  const og = `/og/profile/${p.handle}`;
  return {
    title: `${p.display_name} (@${p.handle})`,
    description: `${p.display_name}'s track record on eiign — ${p.resolved_count} resolved calls.`,
    openGraph: {
      title: `${p.display_name} on eiign`,
      description: `${p.resolved_count} resolved calls. See the receipts.`,
      images: [{ url: og, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${p.display_name} on eiign`,
      images: [og],
    },
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const profile = await getProfileByHandle(handle);
  if (!profile) notFound();

  const [claimsPage, me, following] = await Promise.all([
    listClaims({ authorId: profile.id, limit: 50 }),
    getCurrentProfile(),
    isFollowing(profile.id),
  ]);
  const claims = claimsPage.items;

  const isSelf = me?.id === profile.id;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Cover strip */}
      <div
        className="relative -mx-3 h-28 overflow-hidden rounded-b-3xl sm:-mx-4 md:mx-0 md:rounded-3xl"
        style={{
          background:
            "linear-gradient(135deg, color-mix(in oklab, var(--accent) 60%, var(--background)) 0%, color-mix(in oklab, var(--chart-3) 20%, var(--background)) 100%)",
        }}
      >
        <div className="absolute inset-0 grain opacity-60" aria-hidden />
      </div>

      {/* Header */}
      <header className="-mt-10 px-1 pb-6">
        <div className="flex items-end gap-4">
          <Avatar className="h-20 w-20 ring-4 ring-background">
            {profile.avatar_url ? (
              <AvatarImage src={profile.avatar_url} alt={profile.display_name} />
            ) : null}
            <AvatarFallback className="bg-secondary text-base">
              {initials(profile.display_name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-1 items-center justify-between gap-3 pb-1">
            <div>
              <h1 className="font-heading text-2xl font-semibold leading-tight">
                {profile.display_name}
              </h1>
              <div className="text-sm text-muted-foreground">@{profile.handle}</div>
            </div>
            <div className="flex items-center gap-2">
              <ShareProfileButton handle={profile.handle} />
              {isSelf ? (
                <Button asChild variant="outline" size="sm">
                  <Link href="/me">Edit profile</Link>
                </Button>
              ) : (
                <FollowButton targetId={profile.id} initiallyFollowing={following} />
              )}
            </div>
          </div>
        </div>

        {profile.bio ? (
          <p className="mt-3 text-sm text-pretty">{profile.bio}</p>
        ) : null}

        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {profile.college ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {profile.college}
            </span>
          ) : null}
          <span>Joined {relativeTime(profile.created_at)}</span>
          <span className="tabular-nums">
            {compactNumber(profile.followers_count)} followers ·{" "}
            {compactNumber(profile.following_count)} following
          </span>
        </div>
      </header>

      {/* Track record */}
      <TrackRecord profile={profile} />

      {/* Posts */}
      <section className="mt-6">
        <h2 className="mb-3 font-heading text-lg font-semibold">Receipts</h2>
        {claims.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No receipts yet.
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
