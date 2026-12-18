import { create } from "zustand";
import { persist } from "zustand/middleware";
import { appConfig, type ExportTierId } from "@/config/app.config";
import { PLATFORMS, type PlatformId } from "@/config/platforms.config";
import type { SafeZoneProfileId } from "@/config/safe-zones.config";
import { DEFAULT_PRESET_ID, getPresetById } from "./config-loader";
import type {
  CardHeroMode,
  TradeMood,
  VerifiedPositionMeta,
} from "./renderer/types";
import type { PresetManifest, SubtitleCue } from "./schemas";

export interface EditorSnapshot {
  platformId: PlatformId;
  cardHeroMode: CardHeroMode;
  transparentCardBg: boolean;
  fields: Record<string, string>;
  mood: TradeMood;
  presetId: string;
  customPreset: PresetManifest | null;
  subtitles: SubtitleCue[];
  safeZoneId: SafeZoneProfileId;
  showSafeZoneMask: boolean;
  anonymizeDollarSize: boolean;
  exportTierId: ExportTierId;
  muteAudio: boolean;
  watermarkEnabled: boolean;
  watermarkText: string;
  verifiedMeta: VerifiedPositionMeta | null;
}

interface EditorStore extends EditorSnapshot {
  activeStep: 1 | 2 | 3;
  isPlaying: boolean;
  currentTimeMs: number;
  ocrConfidences: Record<string, number>;
  history: EditorSnapshot[];

  setActiveStep: (step: 1 | 2 | 3) => void;
  setIsPlaying: (playing: boolean) => void;
  setCurrentTimeMs: (ms: number) => void;

  setPlatform: (platformId: PlatformId) => void;
  setCardHeroMode: (mode: CardHeroMode) => void;
  setTransparentCardBg: (transparent: boolean) => void;
  setField: (key: string, value: string) => void;
  applyFieldsBulk: (
    fields: Record<string, string>,
    confidences?: Record<string, number>
  ) => void;
  setMood: (mood: TradeMood) => void;
  setPresetId: (id: string) => void;
  importCustomPreset: (preset: PresetManifest) => void;
  setSubtitles: (subtitles: SubtitleCue[]) => void;
  setSafeZoneId: (id: SafeZoneProfileId) => void;
  setShowSafeZoneMask: (show: boolean) => void;
  setAnonymizeDollarSize: (val: boolean) => void;
  setExportTierId: (id: ExportTierId) => void;
  setMuteAudio: (mute: boolean) => void;
  setWatermarkEnabled: (enabled: boolean) => void;
  setWatermarkText: (text: string) => void;
  setVerifiedMeta: (meta: VerifiedPositionMeta | null) => void;

  undo: () => void;
  resetAll: () => void;
}

function inferMoodFromFields(fields: Record<string, string>): TradeMood | null {
  const pct = fields.pnlPercent?.trim() ?? "";
  const usd = fields.pnlUsd?.trim() ?? "";
  if (pct.startsWith("-") || usd.startsWith("-")) return "loss";
  if (pct.startsWith("+") || usd.startsWith("+")) return "win";
  return null;
}

function createInitialSnapshot(): EditorSnapshot {
  const defaultPreset = getPresetById(DEFAULT_PRESET_ID);
  return {
    platformId: "axiom",
    cardHeroMode: "vector",
    transparentCardBg: true,
    fields: { ...PLATFORMS.axiom.sampleValues },
    mood: "win",
    presetId: defaultPreset.id,
    customPreset: null,
    subtitles: defaultPreset.defaultSubtitles.map((s) => ({ ...s })),
    safeZoneId: "tiktok",
    showSafeZoneMask: true,
    anonymizeDollarSize: appConfig.features.defaultAnonymizeDollarSize,
    exportTierId: "free_720p",
    muteAudio: false,
    watermarkEnabled: appConfig.features.enableWatermark,
    watermarkText: appConfig.brand.watermarkText,
    verifiedMeta: null,
  };
}

function pickSnapshot(s: EditorStore): EditorSnapshot {
  return {
    platformId: s.platformId,
    cardHeroMode: s.cardHeroMode,
    transparentCardBg: s.transparentCardBg,
    fields: { ...s.fields },
    mood: s.mood,
    presetId: s.presetId,
    customPreset: s.customPreset,
    subtitles: s.subtitles.map((c) => ({ ...c })),
    safeZoneId: s.safeZoneId,
    showSafeZoneMask: s.showSafeZoneMask,
    anonymizeDollarSize: s.anonymizeDollarSize,
    exportTierId: s.exportTierId,
    muteAudio: s.muteAudio,
    watermarkEnabled: s.watermarkEnabled,
    watermarkText: s.watermarkText,
    verifiedMeta: s.verifiedMeta,
  };
}

export const useEditorStore = create<EditorStore>()(
  persist(
    (set, get) => ({
      ...createInitialSnapshot(),
      activeStep: 1,
      isPlaying: true,
      currentTimeMs: 0,
      ocrConfidences: {},
      history: [],

      setActiveStep: (activeStep) => set({ activeStep }),
      setIsPlaying: (isPlaying) => set({ isPlaying }),
      setCurrentTimeMs: (currentTimeMs) => set({ currentTimeMs }),

      setCardHeroMode: (cardHeroMode) => set({ cardHeroMode }),
      setTransparentCardBg: (transparentCardBg) => set({ transparentCardBg }),

      setPlatform: (platformId) => {
        const prev = pickSnapshot(get());
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          platformId,
          fields: { ...PLATFORMS[platformId].sampleValues },
          verifiedMeta: null,
          ocrConfidences: {},
        }));
      },

      setField: (key, value) => {
        const prev = pickSnapshot(get());
        const nextFields = { ...prev.fields, [key]: value };
        const inferred =
          key === "pnlPercent" || key === "pnlUsd"
            ? inferMoodFromFields(nextFields)
            : null;
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          fields: nextFields,
          mood: inferred ?? state.mood,
          ...(inferred === "loss" && state.presetId === "villain-drop"
            ? {
                presetId: "red-arc-loss",
                subtitles: getPresetById("red-arc-loss").defaultSubtitles,
              }
            : {}),
        }));
      },

      applyFieldsBulk: (incoming, confidences = {}) => {
        const prev = pickSnapshot(get());
        const nextFields = { ...prev.fields, ...incoming };
        const inferred = inferMoodFromFields(nextFields);
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          fields: nextFields,
          mood: inferred ?? state.mood,
          ocrConfidences: confidences,
        }));
      },

      setMood: (mood) => {
        const prev = pickSnapshot(get());
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          mood,
        }));
      },

      setPresetId: (presetId) => {
        const prev = pickSnapshot(get());
        const preset = getPresetById(presetId);
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          presetId: preset.id,
          customPreset: null,
          mood: preset.mood,
          subtitles: preset.defaultSubtitles.map((s) => ({ ...s })),
          currentTimeMs: 0,
        }));
      },

      importCustomPreset: (preset) => {
        const prev = pickSnapshot(get());
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          presetId: preset.id,
          customPreset: preset,
          mood: preset.mood,
          subtitles: preset.defaultSubtitles.map((s) => ({ ...s })),
          currentTimeMs: 0,
        }));
      },

      setSubtitles: (subtitles) => {
        const prev = pickSnapshot(get());
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          subtitles,
        }));
      },

      setSafeZoneId: (safeZoneId) => {
        const prev = pickSnapshot(get());
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          safeZoneId,
        }));
      },

      setShowSafeZoneMask: (showSafeZoneMask) => set({ showSafeZoneMask }),
      setAnonymizeDollarSize: (anonymizeDollarSize) => {
        const prev = pickSnapshot(get());
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          anonymizeDollarSize,
        }));
      },
      setExportTierId: (exportTierId) => {
        const tier = appConfig.exportTiers[exportTierId];
        set({
          exportTierId,
          watermarkEnabled: tier.watermarkEnabled,
        });
      },
      setMuteAudio: (muteAudio) => set({ muteAudio }),
      setWatermarkEnabled: (watermarkEnabled) => set({ watermarkEnabled }),
      setWatermarkText: (watermarkText) => set({ watermarkText }),
      setVerifiedMeta: (verifiedMeta) => set({ verifiedMeta }),

      undo: () => {
        const hist = get().history;
        if (hist.length === 0) return;
        const last = hist[hist.length - 1]!;
        set({
          ...last,
          history: hist.slice(0, -1),
        });
      },

      resetAll: () => {
        set({
          ...createInitialSnapshot(),
          activeStep: 1,
          isPlaying: false,
          currentTimeMs: 0,
          ocrConfidences: {},
          history: [],
        });
      },
    }),
    {
      name: "pnlanime-studio-draft-v1",
      partialize: (state) => ({
        platformId: state.platformId,
        cardHeroMode: state.cardHeroMode,
        transparentCardBg: state.transparentCardBg,
        fields: state.fields,
        mood: state.mood,
        presetId: state.presetId,
        customPreset: state.customPreset,
        subtitles: state.subtitles,
        safeZoneId: state.safeZoneId,
        showSafeZoneMask: state.showSafeZoneMask,
        anonymizeDollarSize: state.anonymizeDollarSize,
        exportTierId: state.exportTierId,
        muteAudio: state.muteAudio,
        watermarkEnabled: state.watermarkEnabled,
        watermarkText: state.watermarkText,
        verifiedMeta: state.verifiedMeta,
      }),
    }
  )
);
