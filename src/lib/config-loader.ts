import { appConfig } from "@/config/app.config";
import { PLATFORMS } from "@/config/platforms.config";
import { SAFE_ZONES } from "@/config/safe-zones.config";
import villainDropJson from "@/config/presets/villain-drop.json";
import redArcLossJson from "@/config/presets/red-arc-loss.json";
import speedrunFlexJson from "@/config/presets/speedrun-flex.json";
import {
  AppConfigSchema,
  AssetManifestSchema,
  PlatformsConfigSchema,
  PresetManifestSchema,
  SafeZonesConfigSchema,
  type AssetManifest,
  type PresetManifest,
} from "./schemas";

export const validatedAppConfig = AppConfigSchema.parse(appConfig);
export const validatedPlatforms = PlatformsConfigSchema.parse(PLATFORMS);
export const validatedSafeZones = SafeZonesConfigSchema.parse(SAFE_ZONES);

export const BUILTIN_PRESETS: PresetManifest[] = [
  PresetManifestSchema.parse(villainDropJson),
  PresetManifestSchema.parse(redArcLossJson),
  PresetManifestSchema.parse(speedrunFlexJson),
];

export const DEFAULT_PRESET_ID = "villain-drop";

export function getPresetById(id: string): PresetManifest {
  return BUILTIN_PRESETS.find((p) => p.id === id) ?? BUILTIN_PRESETS[0]!;
}

export async function loadAssetManifest(): Promise<AssetManifest | null> {
  try {
    const res = await fetch("/assets/manifest.json", { cache: "no-store" });
    if (!res.ok) return null;
    const raw = await res.json();
    return AssetManifestSchema.parse(raw);
  } catch {
    return null;
  }
}
