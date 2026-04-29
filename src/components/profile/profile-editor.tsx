"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { updateProfileAction } from "@/app/actions/claims";
import type { Profile } from "@/lib/types";

export function ProfileEditor({ profile }: { profile: Profile }) {
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [college, setCollege] = useState(profile.college ?? "");
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      try {
        await updateProfileAction({
          display_name: displayName || undefined,
          handle: handle || undefined,
          bio: bio || undefined,
          college: college || undefined,
        });
        toast.success("Profile updated");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Couldn't save";
        toast.error(msg);
      }
    });
  }

  return (
    <section className="rounded-3xl border border-border bg-card p-5 md:p-6">
      <h2 className="mb-4 font-heading text-lg font-semibold">Profile</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Display name</Label>
          <Input
            id="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={40}
          />
        </div>
        <div>
          <Label htmlFor="handle">Handle</Label>
          <Input
            id="handle"
            value={handle}
            onChange={(e) =>
              setHandle(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))
            }
            maxLength={24}
          />
        </div>
      </div>
      <div className="mt-4">
        <Label htmlFor="bio">Bio</Label>
        <Textarea
          id="bio"
          rows={2}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={280}
        />
      </div>
      <div className="mt-4">
        <Label htmlFor="college">College</Label>
        <Input
          id="college"
          placeholder="e.g. Stanford"
          value={college}
          onChange={(e) => setCollege(e.target.value)}
          maxLength={80}
        />
        <p className="mt-1 text-xs text-muted-foreground">
          Unlocks your campus leaderboard.
        </p>
      </div>
      <div className="mt-4 flex items-center justify-end">
        <Button onClick={save} disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
              Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </div>
    </section>
  );
}
