import { Bell } from "lucide-react";

export const metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 font-heading text-2xl font-semibold tracking-tight">
        Notifications
      </h1>
      <div className="rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center">
        <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
          <Bell className="h-4 w-4" />
        </div>
        <h2 className="font-heading text-lg">You&apos;re all caught up</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Resolutions, cheers, and replies will show up here.
        </p>
      </div>
    </div>
  );
}
