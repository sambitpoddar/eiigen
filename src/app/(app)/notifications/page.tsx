import Link from "next/link";
import {
  Bell,
  Heart,
  MessageSquare,
  UserPlus,
  CheckCircle2,
  XCircle,
  Eye,
  Flame,
  Trophy,
} from "lucide-react";
import { listNotifications, getProfileById } from "@/lib/db";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials, relativeTime, cn } from "@/lib/utils";
import { MarkReadOnMount } from "@/components/notifications/mark-read";
import type { Notification } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notifications" };

const ICON: Record<Notification["kind"], React.ComponentType<{ className?: string }>> = {
  vote: CheckCircle2,
  comment: MessageSquare,
  follow: UserPlus,
  resolved_true: CheckCircle2,
  resolved_false: XCircle,
  watch_resolved: Eye,
  streak: Flame,
  trending: Trophy,
};

const TONE: Record<Notification["kind"], string> = {
  vote: "text-foreground",
  comment: "text-foreground",
  follow: "text-foreground",
  resolved_true: "text-success",
  resolved_false: "text-destructive",
  watch_resolved: "text-foreground",
  streak: "text-warning-foreground",
  trending: "text-warning-foreground",
};

void Heart;

export default async function NotificationsPage() {
  const items = await listNotifications(50);
  // Resolve actor profiles in batch.
  const actorIds = Array.from(
    new Set(items.map((n) => n.actor_id).filter((x): x is string => !!x)),
  );
  const actors = Object.fromEntries(
    await Promise.all(
      actorIds.map(async (id) => [id, await getProfileById(id)] as const),
    ),
  );

  return (
    <div className="mx-auto max-w-2xl">
      <MarkReadOnMount />
      <header className="mb-4 flex items-end justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground">
            Resolutions, cheers, replies, and trending alerts.
          </p>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center">
          <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
            <Bell className="h-4 w-4" />
          </div>
          <h2 className="font-heading text-lg">You&apos;re all caught up</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Make a call and it&apos;ll show up here when it gets attention.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {items.map((n) => {
            const Icon = ICON[n.kind];
            const actor = n.actor_id ? actors[n.actor_id] : null;
            return (
              <li key={n.id}>
                <Link
                  href={n.claim_id ? `/c/${n.claim_id}` : actor ? `/u/${actor.handle}` : "#"}
                  className={cn(
                    "flex items-start gap-3 p-4 transition-colors hover:bg-secondary/40",
                    !n.read && "bg-accent/20",
                  )}
                >
                  <Avatar className="h-9 w-9 shrink-0">
                    <AvatarFallback className="bg-secondary text-xs">
                      {initials(actor?.display_name ?? "")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Icon className={cn("h-3.5 w-3.5", TONE[n.kind])} />
                      <span>{relativeTime(n.created_at)}</span>
                      {!n.read ? (
                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-foreground/80" />
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm">{n.body}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
