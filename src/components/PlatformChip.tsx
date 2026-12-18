"use client";

import { PLATFORMS, type PlatformId } from "@/config/platforms.config";
import { Badge } from "./ui/Badge";

export function PlatformChip({
  platformId,
  suffix,
}: {
  platformId: PlatformId;
  suffix?: string;
}) {
  const name = PLATFORMS[platformId]?.displayName ?? platformId;
  return (
    <Badge variant="platform">
      {suffix ? `${name} ${suffix}` : name}
    </Badge>
  );
}
