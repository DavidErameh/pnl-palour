import { NextResponse } from "next/server";
import { z } from "zod";
import { appConfig } from "@/config/app.config";

const ParseRequestSchema = z.object({
  imageBase64: z.string().min(16).max(20_000_000),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
});

export async function POST(req: Request) {
  if (!appConfig.features.enableCloudOcr || !process.env.OCR_API_KEY) {
    return NextResponse.json(
      {
        error: "Cloud OCR is disabled. Client-side Tesseract.js is active.",
        code: "CLOUD_OCR_DISABLED",
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = ParseRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid image payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const provider = process.env.OCR_PROVIDER || "gemini";
    const apiKey = process.env.OCR_API_KEY;
    const model = process.env.OCR_MODEL || "gemini-2.5-flash";

    const prompt =
      "Extract crypto PnL card fields as strict JSON with keys: ticker, pnlUsd, pnlPercent, invested, position, side (LONG|SHORT), leverage, refHandle. Omit missing keys.";

    if (provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: parsed.data.mimeType,
                    data: parsed.data.imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: "application/json" },
        }),
      });

      if (!res.ok) {
        return NextResponse.json(
          { error: "Upstream Gemini OCR request failed" },
          { status: 502 }
        );
      }

      const json = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText =
        json.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
      const extracted = JSON.parse(rawText);
      return NextResponse.json({ fields: extracted, provider: "gemini" });
    }

    // OpenAI-compatible fallback
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: {
                  url: `data:${parsed.data.mimeType};base64,${parsed.data.imageBase64}`,
                },
              },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Upstream OpenAI OCR request failed" },
        { status: 502 }
      );
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = json.choices?.[0]?.message?.content ?? "{}";
    const extracted = JSON.parse(rawText);
    return NextResponse.json({ fields: extracted, provider: "openai" });
  } catch {
    return NextResponse.json(
      { error: "Failed to parse PnL screenshot" },
      { status: 500 }
    );
  }
}
