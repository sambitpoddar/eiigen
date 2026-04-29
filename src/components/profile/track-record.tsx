import { Flame, Trophy, Scale, Activity } from "lucide-react";
import type { Profile } from "@/lib/types";
import {
  accuracy,
  calibrationTier,
  formatAccuracy,
  reputationScore,
  tierLabel,
  wilsonLowerBound,
} from "@/lib/reputation";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export function TrackRecord({ profile }: { profile: Profile }) {
  const tier = calibrationTier(profile.resolved_count);
  const rep = reputationScore(profile.correct_count, profile.resolved_count);
  const acc = accuracy(profile.correct_count, profile.resolved_count);
  const wlb = wilsonLowerBound(profile.correct_count, profile.resolved_count);

  return (
    <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
        {/* Headline stat */}
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Track record
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <div className="font-heading text-5xl font-semibold tabular-nums">
              {profile.resolved_count === 0
                ? "—"
                : formatAccuracy(profile.correct_count, profile.resolved_count)}
            </div>
            <div className="text-sm text-muted-foreground">
              {profile.resolved_count === 0
                ? "No resolved claims yet."
                : `${profile.correct_count}/${profile.resolved_count} correct`}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <TierBadge tier={tier} />
            <span className="text-xs text-muted-foreground">
              {tierLabel(tier)}
            </span>
          </div>
        </div>

        {/* Bars */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Scale className="h-3 w-3" />
                Calibration (Wilson 80%)
              </span>
              <span className="font-mono tabular-nums">{rep}/100</span>
            </div>
            <Progress value={wlb * 100} className="mt-1 h-2" />
          </div>
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Activity className="h-3 w-3" />
                Raw accuracy
              </span>
              <span className="font-mono tabular-nums">
                {Math.round(acc * 100)}%
              </span>
            </div>
            <Progress value={acc * 100} className="mt-1 h-2" />
          </div>
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Flame className="h-3 w-3" />
                Streak
              </span>
              <span className="font-mono tabular-nums">
                {profile.streak}
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-warning to-destructive"
                style={{
                  width: `${Math.min(100, (profile.streak / 20) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TierBadge({
  tier,
}: {
  tier: ReturnType<typeof calibrationTier>;
}) {
  const tone: Record<ReturnType<typeof calibrationTier>, string> = {
    calibrating: "bg-muted text-muted-foreground",
    bronze: "bg-chart-1/10 text-chart-1 ring-1 ring-inset ring-chart-1/30",
    silver: "bg-chart-3/10 text-chart-3 ring-1 ring-inset ring-chart-3/30",
    gold: "bg-warning/10 text-warning-foreground ring-1 ring-inset ring-warning/40",
  };
  const label: Record<ReturnType<typeof calibrationTier>, string> = {
    calibrating: "Calibrating",
    bronze: "Bronze",
    silver: "Silver",
    gold: "Gold",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
        tone[tier],
      )}
    >
      <Trophy className="h-3 w-3" />
      {label[tier]}
    </span>
  );
}
