"use client";

import { useState, useTransition } from "react";
import { Check, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleFollowAction } from "@/app/actions/claims";
import { toast } from "sonner";

export function FollowButton({
  targetId,
  initiallyFollowing,
}: {
  targetId: string;
  initiallyFollowing: boolean;
}) {
  const [following, setFollowing] = useState(initiallyFollowing);
  const [pending, startTransition] = useTransition();

  function onToggle() {
    setFollowing((f) => !f);
    startTransition(async () => {
      try {
        await toggleFollowAction(targetId);
      } catch {
        setFollowing((f) => !f);
        toast.error("Couldn't update follow");
      }
    });
  }

  return (
    <Button
      size="sm"
      variant={following ? "secondary" : "default"}
      onClick={onToggle}
      disabled={pending}
      className="rounded-full"
    >
      {following ? (
        <>
          <Check className="h-3.5 w-3.5" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="h-3.5 w-3.5" />
          Follow
        </>
      )}
    </Button>
  );
}
