import { NextResponse } from "next/server";
import { z } from "zod";
import { appConfig } from "@/config/app.config";
import {
  groupHyperliquidFills,
  type HyperliquidFill,
} from "@/lib/history/hyperliquid-trades";

const AddressSchema = z.object({
  address: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/, "Must be a valid 42-char EVM address (0x...)"),
});

// Simple in-memory cache + per-IP rate limit for V1
const cache = new Map<string, { expiresAt: number; data: unknown }>();
const rateMap = new Map<string, { count: number; resetAt: number }>();

export async function POST(req: Request) {
  if (!appConfig.features.enableHyperliquidVerify) {
    return NextResponse.json(
      { error: "Hyperliquid verification is disabled" },
      { status: 503 }
    );
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const rate = rateMap.get(ip);
  if (rate && rate.resetAt > now) {
    if (rate.count >= 20) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Try again in a minute." },
        { status: 429 }
      );
    }
    rate.count += 1;
  } else {
    rateMap.set(ip, { count: 1, resetAt: now + 60_000 });
  }

  try {
    const body = await req.json();
    const parsed = AddressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid Hyperliquid address",
        },
        { status: 400 }
      );
    }

    const address = parsed.data.address;
    const cached = cache.get(address.toLowerCase());
    if (cached && cached.expiresAt > now) {
      return NextResponse.json(cached.data);
    }

    const infoUrl =
      process.env.HYPERLIQUID_INFO_API_URL || "https://api.hyperliquid.xyz/info";

    const [stateRes, fillsRes] = await Promise.all([
      fetch(infoUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "clearinghouseState",
          user: address,
        }),
        signal: AbortSignal.timeout(8000),
      }),
      fetch(infoUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "userFills",
          user: address,
        }),
        signal: AbortSignal.timeout(8000),
      }),
    ]);

    if (!stateRes.ok) {
      return NextResponse.json(
        { error: "Hyperliquid Info API returned an error" },
        { status: 502 }
      );
    }

    const state = (await stateRes.json()) as {
      assetPositions?: Array<{
        position?: {
          coin?: string;
          szi?: string;
          entryPx?: string;
          positionValue?: string;
          unrealizedPnl?: string;
          returnOnEquity?: string;
          leverage?: { value?: number };
        };
      }>;
    };

    const positions = (state.assetPositions ?? [])
      .map((ap) => ap.position)
      .filter((p): p is NonNullable<typeof p> => Boolean(p && p.coin))
      .map((p) => {
        const sizeNum = parseFloat(p.szi ?? "0");
        const pnlNum = parseFloat(p.unrealizedPnl ?? "0");
        const roePct = parseFloat(p.returnOnEquity ?? "0") * 100;
        return {
          ticker: `${p.coin}-PERP`,
          side: sizeNum >= 0 ? "LONG" : "SHORT",
          leverage: p.leverage?.value ? `${p.leverage.value}x` : "1x",
          pnlUsd: `${pnlNum >= 0 ? "+" : "-"}$${Math.abs(pnlNum).toLocaleString("en-US", {
            maximumFractionDigits: 2,
          })}`,
          pnlPercent: `${roePct >= 0 ? "+" : ""}${roePct.toFixed(2)}%`,
          invested: p.entryPx ? `$${p.entryPx}` : "",
          position: p.positionValue
            ? `$${Math.abs(parseFloat(p.positionValue)).toLocaleString("en-US", {
                maximumFractionDigits: 0,
              })}`
            : "",
          isWin: pnlNum >= 0,
        };
      });

    const rawFills = fillsRes.ok
      ? ((await fillsRes.json()) as HyperliquidFill[])
      : [];
    const closedTrades = Array.isArray(rawFills)
      ? groupHyperliquidFills(rawFills)
      : [];

    const payload = {
      address,
      verifiedAtIso: new Date().toISOString(),
      positions,
      closedTrades,
    };

    cache.set(address.toLowerCase(), {
      expiresAt: now + 15_000,
      data: payload,
    });

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { error: "Failed to verify Hyperliquid position" },
      { status: 500 }
    );
  }
}
