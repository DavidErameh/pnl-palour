"use client";

import type { SafeZoneProfileId } from "@/config/safe-zones.config";
import { useEditorStore } from "@/lib/store";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "./ui/Button";
import { SegmentedControl } from "./ui/SegmentedControl";

export function SafeZoneToggle() {
  const showSafeZoneMask = useEditorStore((s) => s.showSafeZoneMask);
  const safeZoneId = useEditorStore((s) => s.safeZoneId);
  const setShowSafeZoneMask = useEditorStore((s) => s.setShowSafeZoneMask);
  const setSafeZoneId = useEditorStore((s) => s.setSafeZoneId);

  return (
    <div className="flex items-center justify-end gap-2 w-full">
      {showSafeZoneMask && (
        <SegmentedControl<SafeZoneProfileId>
          size="sm"
          ariaLabel="Safe zone profile"
          value={safeZoneId}
          onChange={setSafeZoneId}
          className="w-56"
          options={[
            { value: "tiktok", label: "TikTok" },
            { value: "instagram_reels", label: "Reels" },
            { value: "universal", label: "Universal" },
          ]}
        />
      )}
      <Button
        variant="icon"
        size="sm"
        onClick={() => setShowSafeZoneMask(!showSafeZoneMask)}
        aria-label={showSafeZoneMask ? "Hide safe-zone mask" : "Show safe-zone mask"}
        aria-pressed={showSafeZoneMask}
        title="Toggle safe-zone overlay"
      >
        {showSafeZoneMask ? (
          <Eye className="w-4 h-4 text-white" strokeWidth={1.5} />
        ) : (
          <EyeOff className="w-4 h-4" strokeWidth={1.5} />
        )}
      </Button>
    </div>
  );
}
