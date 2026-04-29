"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Plus, Trophy, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home;
  primary?: boolean;
};

const ITEMS: NavItem[] = [
  { href: "/feed", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/new", label: "Post", icon: Plus, primary: true },
  { href: "/leaderboard", label: "Top", icon: Trophy },
  { href: "/me", label: "Me", icon: UserIcon },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 glass pb-[max(env(safe-area-inset-bottom),0px)] lg:hidden">
      <ul className="mx-auto flex max-w-md items-stretch justify-around">
        {ITEMS.map((it) => {
          const active =
            pathname === it.href || pathname?.startsWith(it.href + "/");
          const Icon = it.icon;
          if (it.primary) {
            return (
              <li key={it.href} className="flex items-center justify-center -mt-3">
                <Link
                  href={it.href}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-foreground text-background shadow-lg shadow-foreground/20 ring-4 ring-background transition-transform active:scale-95"
                  aria-label={it.label}
                >
                  <Icon className="h-5 w-5" />
                </Link>
              </li>
            );
          }
          return (
            <li key={it.href} className="flex-1">
              <Link
                href={it.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 px-2 pt-2 pb-2 text-[10px]",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <Icon className={cn("h-5 w-5", active && "text-foreground")} />
                <span>{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
