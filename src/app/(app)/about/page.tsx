import Link from "next/link";
import { ArrowRight, ShieldCheck, Trophy, Flame, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/brand";

export const metadata = { title: "About oRIGIN" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl pb-20">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5" />
        Manifesto · v0
      </div>
      <h1 className="font-heading text-4xl font-semibold leading-tight tracking-tight text-balance md:text-5xl">
        The internet broke trust. <br />
        <span className="text-muted-foreground font-serif italic font-normal">
          Track records can rebuild it.
        </span>
      </h1>

      <div className="prose prose-neutral mt-6 max-w-none text-pretty text-base leading-relaxed text-foreground dark:prose-invert">
        <p>
          Half the web is written by machines now. Reviews are bought.
          Credentials don&apos;t predict judgment. Follower counts measure
          nothing except older follower counts. You open the internet to decide
          what to believe, and the internet shrugs.
        </p>
        <p className="font-serif italic text-muted-foreground">
          <Wordmark size="sm" /> is built on a simple premise: the one thing
          AI still can&apos;t fake is a long, public, verified record of being right.
        </p>
        <p>
          Every post here is a call — a prediction, a commitment, or a
          recommendation. Each has a date. On that date, the community votes
          on what actually happened. That verdict goes on your record
          forever.
        </p>
        <p>
          Over months, you build something the rest of the internet cannot:
          a batting average. Your profile isn&apos;t your resume. It&apos;s your
          track record.
        </p>
        <p>
          Starts at your campus. Spreads from there.
        </p>
      </div>

      <ul className="mt-8 grid gap-3 sm:grid-cols-3">
        <Pillar
          icon={<ShieldCheck className="h-4 w-4" />}
          title="Verified"
          body="Every claim has a date. The community resolves it."
        />
        <Pillar
          icon={<Trophy className="h-4 w-4" />}
          title="Calibrated"
          body="Tiers earned by sample size, not volume."
        />
        <Pillar
          icon={<Flame className="h-4 w-4" />}
          title="Viral"
          body="Campus leaderboards turn it into a sport."
        />
      </ul>

      <div className="mt-10 flex items-center gap-3">
        <Button asChild className="rounded-full">
          <Link href="/feed">
            Start your record <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
        <Button asChild variant="ghost" className="rounded-full">
          <Link href="/leaderboard">See the leaderboard</Link>
        </Button>
      </div>
    </div>
  );
}

function Pillar({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <li className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-md bg-secondary">
        {icon}
      </div>
      <div className="font-heading text-sm font-semibold">{title}</div>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </li>
  );
}
