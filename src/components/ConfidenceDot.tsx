"use client";

export function ConfidenceDot({
  confidence,
}: {
  confidence?: number;
}) {
  if (typeof confidence !== "number") return null;
  const low = confidence < 0.75;
  return (
    <span
      title={
        low
          ? `Low confidence (${Math.round(confidence * 100)}%) — please confirm`
          : `High confidence (${Math.round(confidence * 100)}%)`
      }
      aria-label={low ? "Low confidence" : "High confidence"}
      className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${
        low ? "bg-[#FBBF24]" : "bg-white"
      }`}
    />
  );
}
