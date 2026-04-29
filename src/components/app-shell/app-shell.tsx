import Link from "next/link";
import {
  Compass,
  Trophy,
  PlusCircle,
  User as UserIcon,
  Search,
  Bell,
} from "lucide-react";
import { BrandMark, Wordmark } from "@/components/brand";
import { SidebarNav } from "./sidebar-nav";
import { BottomNav } from "./bottom-nav";
import { getCurrentProfile, unreadNotificationsCount } from "@/lib/db";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const [me, unread] = await Promise.all([
    getCurrentProfile(),
    unreadNotificationsCount(),
  ]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 glass border-b border-border/60 lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark />
            <Wordmark size="md" />
          </Link>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" asChild aria-label="Search">
              <Link href="/search"><Search /></Link>
            </Button>
            <Button variant="ghost" size="icon-sm" asChild aria-label="Notifications">
              <Link href="/notifications" className="relative">
                <Bell />
                {unread > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-semibold text-destructive-foreground">
                    {unread > 9 ? "9+" : unread}
                  </span>
                ) : null}
              </Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-3 sm:px-4 lg:px-6">
        {/* Desktop sidebar */}
        <aside className="hidden h-dvh w-64 shrink-0 flex-col border-r border-border/60 py-6 pr-4 lg:sticky lg:top-0 lg:flex">
          <Link href="/" className="mb-8 flex items-center gap-2.5 px-2">
            <BrandMark />
            <Wordmark size="md" />
          </Link>
          <SidebarNav />
          <div className="mt-6 px-2">
            <Button asChild className="w-full rounded-full">
              <Link href="/new">
                <PlusCircle className="mr-1 h-4 w-4" />
                New receipt
              </Link>
            </Button>
          </div>
          <div className="mt-auto flex items-center gap-3 rounded-xl border border-border bg-card p-2">
            <Link href="/me" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 hover:bg-secondary">
              <Avatar className="h-8 w-8">
                {me?.avatar_url ? <AvatarImage src={me.avatar_url} alt={me.display_name} /> : null}
                <AvatarFallback className="bg-secondary text-xs">
                  {initials(me?.display_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 text-left">
                <div className="truncate text-sm font-medium">{me?.display_name ?? "Guest"}</div>
                <div className="truncate text-xs text-muted-foreground">@{me?.handle ?? "guest"}</div>
              </div>
            </Link>
            <ThemeToggle />
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 pb-24 pt-2 lg:py-6">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <BottomNav />
    </div>
  );
}

// Re-exports for icon used in nav definitions if needed elsewhere.
export const NAV_ICONS = { Compass, Trophy, UserIcon };
