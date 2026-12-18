import { NextResponse } from "next/server";
import { z } from "zod";
import {
  computeSolanaTokenPnl,
  type HeliusEnhancedTx,
} from "@/lib/history/solana-pnl";

const SolanaAddressSchema = z.object({
  address: z
    .string()
    .trim()
    .regex(
      /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
      "Must be a valid base58 Solana wallet address"
    ),
});

const cache = new Map<string, { expiresAt: number; data: unknown }>();
const rateMap = new Map<string, { count: number; resetAt: number }>();

export async function POST(req: Request) {
  const apiKey = process.env.HELIUS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Solana wallet history requires HELIUS_API_KEY on the server. Paste a screenshot or enter manually.",
        code: "HELIUS_DISABLED",
      },
      { status: 503 }
    );
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const rate = rateMap.get(ip);
  if (rate && rate.resetAt > now) {
    if (rate.count >= 15) {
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
    const parsed = SolanaAddressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid Solana address" },
        { status: 400 }
      );
    }

    const address = parsed.data.address;
    const cached = cache.get(address);
    if (cached && cached.expiresAt > now) {
      return NextResponse.json(cached.data);
    }

    const url = `https://api.helius.xyz/v0/addresses/${encodeURIComponent(
      address
    )}/transactions?api-key=${encodeURIComponent(apiKey)}&limit=100`;

    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) {
      return NextResponse.json(
        { error: "Helius API returned an error" },
        { status: 502 }
      );
    }

    const txs = (await res.json()) as HeliusEnhancedTx[];
    const trades = Array.isArray(txs)
      ? computeSolanaTokenPnl(txs, address)
      : [];

    const payload = {
      address,
      verifiedAtIso: new Date().toISOString(),
      provider: "helius",
      trades,
    };

    cache.set(address, { expiresAt: now + 30_000, data: payload });
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch Solana wallet history" },
      { status: 500 }
    );
  }
}
