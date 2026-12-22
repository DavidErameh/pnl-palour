import { create } from "zustand";
import { persist } from "zustand/middleware";
import { appConfig, type ExportTierId } from "@/config/app.config";
import { PLATFORMS, type PlatformId } from "@/config/platforms.config";
import type { SafeZoneProfileId } from "@/config/safe-zones.config";
import type {
  ExportProgressInfo,
  Trade,
  TradeSource,
} from "@/types/ui-contracts";
import { DEFAULT_PRESET_ID, getPresetById } from "./config-loader";
import {
  DEFAULT_MEDIA_ADJUSTMENTS,
  type CardHeroMode,
  type ClipFitMode,
  type MediaAdjustments,
  type TradeMood,
  type VerifiedPositionMeta,
} from "./renderer/types";
import type { PresetManifest, SubtitleCue } from "./schemas";

export { DEFAULT_MEDIA_ADJUSTMENTS };
export type { MediaAdjustments };

export interface EditorSnapshot {
  hasTradeData: boolean;
  tradeSource: TradeSource;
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
  adjustments: MediaAdjustments;
}

interface EditorStore extends EditorSnapshot {
  activeInputTab: TradeSource;
  centerView: "preview" | "library";
  selectedEditId: string | null;
  selectedEditDurationMs: number | null;
  clipFitMode: ClipFitMode;
  selectedClipPackId: string | null;
  selectedAudioTrackId: string | null;
  isDraggingOver: boolean;
  isPlaying: boolean;
  currentTimeMs: number;
  ocrConfidences: Record<string, number>;

  screenshotStatus: "idle" | "processing" | "success" | "partial" | "error";
  screenshotError: string | null;
  screenshotMeta: { name: string; thumbUrl: string } | null;

  walletStatus:
    | "idle"
    | "loading"
    | "success"
    | "empty"
    | "error"
    | "unavailable";
  walletError: string | null;
  walletTrades: Trade[];
  selectedTradeId: string | null;

  exportStatus: "idle" | "exporting" | "done" | "error";
  exportProgress: ExportProgressInfo | null;
  exportSizeMb: number | null;
  exportError: string | null;

  history: EditorSnapshot[];

  setActiveInputTab: (tab: TradeSource) => void;
  setCenterView: (view: "preview" | "library") => void;
  selectEdit: (
    id: string | null,
    fitMode?: ClipFitMode,
    durationMs?: number | null
  ) => void;
  setClipFitMode: (mode: ClipFitMode) => void;
  setSelectedClipPackId: (id: string | null) => void;
  setSelectedAudioTrackId: (id: string | null) => void;
  setIsDraggingOver: (dragging: boolean) => void;
  setIsPlaying: (playing: boolean) => void;
  setCurrentTimeMs: (ms: number) => void;

  setScreenshotState: (
    status: EditorStore["screenshotStatus"],
    error?: string | null,
    meta?: { name: string; thumbUrl: string } | null
  ) => void;
  setWalletState: (
    status: EditorStore["walletStatus"],
    error?: string | null,
    trades?: Trade[]
  ) => void;
  selectWalletTrade: (trade: Trade, address: string) => void;
  setExportState: (
    status: EditorStore["exportStatus"],
    progress?: ExportProgressInfo | null,
    sizeMb?: number | null,
    error?: string | null
  ) => void;

  setPlatform: (platformId: PlatformId) => void;
  setCardHeroMode: (mode: CardHeroMode) => void;
  setTransparentCardBg: (transparent: boolean) => void;
  setField: (key: string, value: string) => void;
  applyScreenshotFields: (
    platformId: PlatformId,
    fields: Record<string, string>,
    confidences: Record<string, number>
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
  setAdjustments: (patch: Partial<MediaAdjustments>) => void;
  resetAdjustments: () => void;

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
    hasTradeData: false,
    tradeSource: "screenshot",
    platformId: "axiom",
    cardHeroMode: "vector",
    transparentCardBg: true,
    fields: { ...PLATFORMS.axiom.sampleValues },
    mood: "win",
    presetId: defaultPreset.id,
    customPreset: null,
    subtitles: defaultPreset.defaultSubtitles.map((s) => ({ ...s })),
    safeZoneId: "tiktok",
    showSafeZoneMask: false,
    anonymizeDollarSize: appConfig.features.defaultAnonymizeDollarSize,
    exportTierId: "free_720p",
    muteAudio: false,
    watermarkEnabled: appConfig.features.enableWatermark,
    watermarkText: appConfig.brand.watermarkText,
    verifiedMeta: null,
    adjustments: { ...DEFAULT_MEDIA_ADJUSTMENTS },
  };
}

function pickSnapshot(s: EditorStore): EditorSnapshot {
  return {
    hasTradeData: s.hasTradeData,
    tradeSource: s.tradeSource,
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
    adjustments: { ...s.adjustments },
  };
}

export const useEditorStore = create<EditorStore>()(
  persist(
    (set, get) => ({
      ...createInitialSnapshot(),
      activeInputTab: "screenshot",
      centerView: "preview",
      selectedEditId: null,
      selectedEditDurationMs: null,
      clipFitMode: "cover",
      selectedClipPackId: null,
      selectedAudioTrackId: null,
      isDraggingOver: false,
      isPlaying: false,
      currentTimeMs: 0,
      ocrConfidences: {},

      screenshotStatus: "idle",
      screenshotError: null,
      screenshotMeta: null,

      walletStatus: "idle",
      walletError: null,
      walletTrades: [],
      selectedTradeId: null,

      exportStatus: "idle",
      exportProgress: null,
      exportSizeMb: null,
      exportError: null,

      history: [],

      setActiveInputTab: (activeInputTab) => set({ activeInputTab }),
      setCenterView: (centerView) => set({ centerView }),
      selectEdit: (selectedEditId, fitMode, durationMs) =>
        set((state) => ({
          selectedEditId,
          ...(fitMode ? { clipFitMode: fitMode } : {}),
          ...(durationMs !== undefined
            ? { selectedEditDurationMs: durationMs }
            : {}),
          currentTimeMs: 0,
          isPlaying: selectedEditId !== null || state.hasTradeData,
        })),
      setClipFitMode: (clipFitMode) => set({ clipFitMode }),
      setSelectedClipPackId: (selectedClipPackId) => set({ selectedClipPackId }),
      setSelectedAudioTrackId: (selectedAudioTrackId) =>
        set({ selectedAudioTrackId }),
      setIsDraggingOver: (isDraggingOver) => set({ isDraggingOver }),
      setIsPlaying: (isPlaying) => set({ isPlaying }),
      setCurrentTimeMs: (currentTimeMs) => set({ currentTimeMs }),

      setScreenshotState: (screenshotStatus, screenshotError = null, screenshotMeta) =>
        set((state) => ({
          screenshotStatus,
          screenshotError,
          ...(screenshotMeta !== undefined ? { screenshotMeta } : {}),
          ...(screenshotStatus === "error" ? { hasTradeData: state.hasTradeData } : {}),
        })),

      setWalletState: (walletStatus, walletError = null, walletTrades) =>
        set((state) => ({
          walletStatus,
          walletError,
          ...(walletTrades !== undefined ? { walletTrades } : {}),
          ...(walletStatus === "empty" ? { selectedTradeId: null } : {}),
          ...(!state.hasTradeData ? {} : {}),
        })),

      selectWalletTrade: (trade, address) => {
        const prev = pickSnapshot(get());
        const mood: TradeMood = trade.isWin ? "win" : "loss";
        const nextPresetId = mood === "loss" ? "red-arc-loss" : "villain-drop";
        const nextPreset = getPresetById(nextPresetId);

        set((state) => ({
          history: [...state.history.slice(-19), prev],
          hasTradeData: true,
          tradeSource: "wallet",
          selectedTradeId: trade.id,
          platformId: trade.platformId,
          cardHeroMode: "vector",
          fields: {
            ...PLATFORMS[trade.platformId].sampleValues,
            ticker: trade.ticker,
            ...(trade.side ? { side: trade.side } : {}),
            ...(trade.leverage ? { leverage: trade.leverage } : {}),
            pnlUsd: trade.pnlUsd,
            pnlPercent: trade.pnlPercent,
            ...(trade.invested ? { invested: trade.invested } : {}),
            ...(trade.position ? { position: trade.position } : {}),
          },
          mood,
          presetId: nextPreset.id,
          subtitles: nextPreset.defaultSubtitles.map((s) => ({ ...s })),
          verifiedMeta: trade.verified
            ? {
                address,
                verifiedAtIso: new Date().toISOString(),
                source: trade.source,
              }
            : null,
          ocrConfidences: {},
          isPlaying: true,
          currentTimeMs: 0,
        }));
      },

      setExportState: (
        exportStatus,
        exportProgress = null,
        exportSizeMb = null,
        exportError = null
      ) =>
        set({
          exportStatus,
          exportProgress,
          exportSizeMb,
          exportError,
        }),

      setCardHeroMode: (cardHeroMode) => set({ cardHeroMode }),
      setTransparentCardBg: (transparentCardBg) => set({ transparentCardBg }),

      setPlatform: (platformId) => {
        const prev = pickSnapshot(get());
        set((state) => ({
          history: [...state.history.slice(-19), prev],
          hasTradeData: true,
          tradeSource: "manual",
          platformId,
          cardHeroMode: "vector",
          fields: { ...PLATFORMS[platformId].sampleValues },
          verifiedMeta: null,
          ocrConfidences: {},
          isPlaying: true,
        }));
      },

      setField: (key, value) => {
        const prev = pickSnapshot(get());
        const nextFields = { ...prev.fields, [key]: value };
        const inferred =
          key === "pnlPercent" || key === "pnlUsd"
            ? inferMoodFromFields(nextFields)
            : null;
        const nextMood = inferred ?? prev.mood;
        const nextPresetId =
          inferred === "loss" && prev.presetId === "villain-drop"
            ? "red-arc-loss"
            : inferred === "win" && prev.presetId === "red-arc-loss"
              ? "villain-drop"
              : prev.presetId;

        set((state) => ({
          history: [...state.history.slice(-19), prev],
          hasTradeData: true,
          fields: nextFields,
          mood: nextMood,
          presetId: nextPresetId,
          ...(nextPresetId !== prev.presetId
            ? {
                subtitles: getPresetById(nextPresetId).defaultSubtitles.map(
                  (s) => ({ ...s })
                ),
              }
            : {}),
          isPlaying: true,
        }));
      },

      applyScreenshotFields: (platformId, incoming, confidences) => {
        const prev = pickSnapshot(get());
        const nextFields = {
          ...PLATFORMS[platformId].sampleValues,
          ...incoming,
        };
        const inferred = inferMoodFromFields(nextFields) ?? "win";
        const nextPresetId =
          inferred === "loss" ? "red-arc-loss" : "villain-drop";
        const nextPreset = getPresetById(nextPresetId);

        set((state) => ({
          history: [...state.history.slice(-19), prev],
          hasTradeData: true,
          tradeSource: "screenshot",
          platformId,
          cardHeroMode: "cutout",
          fields: nextFields,
          mood: inferred,
          presetId: nextPreset.id,
          subtitles: nextPreset.defaultSubtitles.map((s) => ({ ...s })),
          verifiedMeta: null,
          ocrConfidences: confidences,
          isPlaying: true,
          currentTimeMs: 0,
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
      setAdjustments: (patch) =>
        set((state) => ({
          adjustments: { ...state.adjustments, ...patch },
        })),
      resetAdjustments: () =>
        set({ adjustments: { ...DEFAULT_MEDIA_ADJUSTMENTS } }),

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
          activeInputTab: "screenshot",
          isPlaying: false,
          currentTimeMs: 0,
          ocrConfidences: {},
          screenshotStatus: "idle",
          screenshotError: null,
          screenshotMeta: null,
          walletStatus: "idle",
          walletError: null,
          walletTrades: [],
          selectedTradeId: null,
          exportStatus: "idle",
          exportProgress: null,
          exportSizeMb: null,
          exportError: null,
          history: [],
        });
      },
    }),
    {
      name: "pnlanime-studio-v3-draft",
      merge: (persistedState, currentState) => {
        const saved = (persistedState ?? {}) as Partial<EditorSnapshot>;
        return {
          ...currentState,
          ...saved,
          adjustments: {
            ...DEFAULT_MEDIA_ADJUSTMENTS,
            ...(saved.adjustments ?? {}),
          },
        };
      },
      partialize: (state) => ({
        platformId: state.platformId,
        watermarkEnabled: state.watermarkEnabled,
        watermarkText: state.watermarkText,
        anonymizeDollarSize: state.anonymizeDollarSize,
        exportTierId: state.exportTierId,
        muteAudio: state.muteAudio,
        selectedEditId: state.selectedEditId,
        selectedEditDurationMs: state.selectedEditDurationMs,
        clipFitMode: state.clipFitMode,
        selectedClipPackId: state.selectedClipPackId,
        selectedAudioTrackId: state.selectedAudioTrackId,
        adjustments: { ...state.adjustments },
      }),
    }
  )
);
