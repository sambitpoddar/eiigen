import { ImageResponse } from "next/og";
import { getProfileByHandle } from "@/lib/db";
import { formatAccuracy, tierLabel, calibrationTier } from "@/lib/reputation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ handle: string }> },
) {
  const { handle } = await params;
  const p = await getProfileByHandle(handle);
  const accuracy = p
    ? formatAccuracy(p.correct_count, p.resolved_count)
    : "—";
  const tier = p ? tierLabel(calibrationTier(p.resolved_count)) : "Unranked";
  const display = p?.display_name ?? "eiign user";
  const college = p?.college ?? "";
  const resolved = p?.resolved_count ?? 0;
  const streak = p?.streak ?? 0;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#0a0a0f",
          color: "#fafafa",
          padding: 64,
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              backgroundColor: "#fafafa",
              color: "#0a0a0f",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontStyle: "italic",
              fontSize: 32,
              lineHeight: 1,
            }}
          >
            e
          </div>
          <div style={{ display: "flex", alignItems: "baseline", fontSize: 28 }}>
            <span style={{ fontStyle: "italic" }}>ei</span>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 800 }}>ign</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 80 }}>
          <div style={{ fontSize: 30, color: "#a1a1aa" }}>@{handle}</div>
          <div style={{ fontSize: 64, marginTop: 4, lineHeight: 1.05 }}>
            {display}
          </div>
          {college ? (
            <div style={{ fontSize: 22, color: "#a1a1aa", marginTop: 6 }}>
              {college}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            gap: 32,
            marginTop: 56,
            alignItems: "flex-end",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 18, color: "#a1a1aa", textTransform: "uppercase", letterSpacing: 1 }}>
              Track record
            </div>
            <div style={{ fontSize: 110, fontFamily: "Inter, sans-serif", fontWeight: 800, lineHeight: 1 }}>
              {accuracy}
            </div>
            <div style={{ fontSize: 22, color: "#a1a1aa", marginTop: 6 }}>
              across {resolved} resolved {resolved === 1 ? "call" : "calls"}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: "auto", alignItems: "flex-end" }}>
            <div style={{ fontSize: 18, color: "#a1a1aa", textTransform: "uppercase", letterSpacing: 1 }}>
              Tier
            </div>
            <div style={{ fontSize: 40, fontFamily: "Inter, sans-serif", fontWeight: 600 }}>
              {tier}
            </div>
            <div style={{ fontSize: 22, color: "#a1a1aa", marginTop: 6 }}>
              streak · {streak}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: "auto",
            paddingTop: 40,
            display: "flex",
            justifyContent: "space-between",
            color: "#a1a1aa",
            fontSize: 22,
            fontFamily: "Georgia, serif",
            fontStyle: "italic",
          }}
        >
          <span>Where your track record begins.</span>
          <span>eiign.app</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
