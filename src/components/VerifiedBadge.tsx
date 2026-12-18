"use client";

import { Badge } from "./ui/Badge";

export function VerifiedBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return <Badge variant="verified">Verified on-chain</Badge>;
}
