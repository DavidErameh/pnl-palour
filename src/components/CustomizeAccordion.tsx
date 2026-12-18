"use client";

import { useState } from "react";
import { Download, FileJson, Plus, Trash2, Upload } from "lucide-react";
import { BUILTIN_PRESETS, getPresetById } from "@/lib/config-loader";
import type { CardHeroMode } from "@/lib/renderer/types";
import { PresetManifestSchema } from "@/lib/schemas";
import { useEditorStore } from "@/lib/store";
import { Accordion } from "./ui/Accordion";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { SegmentedControl } from "./ui/SegmentedControl";
import { Switch } from "./ui/Switch";

interface CustomizeAccordionProps {
  byoVideoName: string | null;
  byoAudioName: string | null;
  hasCutout: boolean;
  onSelectByoVideo: (file: File | null) => void;
  onSelectByoAudio: (file: File | null) => void;
}

export function CustomizeAccordion({
  byoVideoName,
  byoAudioName,
  hasCutout,
  onSelectByoVideo,
  onSelectByoAudio,
}: CustomizeAccordionProps) {
  return (
    <Accordion title="Customize" defaultOpen={false}>
      <div className="space-y-2.5">
        <StyleSection />
        <MediaSection
          byoVideoName={byoVideoName}
          byoAudioName={byoAudioName}
          onSelectByoVideo={onSelectByoVideo}
          onSelectByoAudio={onSelectByoAudio}
        />
        <SubtitlesSection />
        <PrivacySection />
        <CardModeSection hasCutout={hasCutout} />
      </div>
    </Accordion>
  );
}

export function StyleSection() {
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const setPresetId = useEditorStore((s) => s.setPresetId);
  const importCustomPreset = useEditorStore((s) => s.importCustomPreset);
  const [importError, setImportError] = useState("");

  const activePreset = customPreset ?? getPresetById(presetId);

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(activePreset, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activePreset.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportJson(file: File) {
    setImportError("");
    try {
      const parsed = PresetManifestSchema.safeParse(
        JSON.parse(await file.text())
      );
      if (!parsed.success) {
        setImportError("Invalid preset JSON.");
        return;
      }
      importCustomPreset(parsed.data);
    } catch {
      setImportError("Could not parse JSON.");
    }
  }

  return (
    <Accordion title="Style">
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {BUILTIN_PRESETS.map((p) => {
            const active = presetId === p.id && !customPreset;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPresetId(p.id)}
                className={`aspect-square p-2 rounded-[10px] border text-left flex flex-col justify-between transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
                  active
                    ? "bg-[#1C1C1C] border-white text-white"
                    : "bg-[#141414] border-[#2E2E2E] text-[#A3A3A3] hover:text-white"
                }`}
              >
                <span className="text-xs font-medium leading-tight">
                  {p.name}
                </span>
                <span className="text-[11px] text-[#6B6B6B] tabular-nums">
                  {p.totalDurationMs / 1000}s
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={handleExportJson}>
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            Export JSON
          </Button>
          <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] text-xs font-medium text-[#A3A3A3] hover:text-white hover:bg-[#1C1C1C] cursor-pointer transition-colors">
            <FileJson className="w-3.5 h-3.5" strokeWidth={1.5} />
            Import JSON
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImportJson(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        {importError && <p className="text-xs text-[#F87171]">{importError}</p>}
      </div>
    </Accordion>
  );
}

export function MediaSection({
  byoVideoName,
  byoAudioName,
  onSelectByoVideo,
  onSelectByoAudio,
}: {
  byoVideoName: string | null;
  byoAudioName: string | null;
  onSelectByoVideo: (file: File | null) => void;
  onSelectByoAudio: (file: File | null) => void;
}) {
  const muteAudio = useEditorStore((s) => s.muteAudio);
  const setMuteAudio = useEditorStore((s) => s.setMuteAudio);

  return (
    <Accordion title="Media">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <label className="w-full h-10 px-3 rounded-[10px] border border-white/20 hover:bg-[#1C1C1C] hover:border-white/40 flex items-center justify-between text-sm font-medium text-white cursor-pointer transition-colors">
            <span className="truncate">{byoVideoName || "Upload clip"}</span>
            <Upload className="w-4 h-4 shrink-0 text-[#A3A3A3]" strokeWidth={1.5} />
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={(e) => onSelectByoVideo(e.target.files?.[0] ?? null)}
            />
          </label>
          {byoVideoName && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelectByoVideo(null)}
            >
              Clear clip
            </Button>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="w-full h-10 px-3 rounded-[10px] border border-white/20 hover:bg-[#1C1C1C] hover:border-white/40 flex items-center justify-between text-sm font-medium text-white cursor-pointer transition-colors">
            <span className="truncate">{byoAudioName || "Upload audio"}</span>
            <Upload className="w-4 h-4 shrink-0 text-[#A3A3A3]" strokeWidth={1.5} />
            <input
              type="file"
              accept="audio/mpeg,audio/wav,audio/mp4,audio/x-m4a"
              className="hidden"
              onChange={(e) => onSelectByoAudio(e.target.files?.[0] ?? null)}
            />
          </label>
          {byoAudioName && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelectByoAudio(null)}
            >
              Clear audio
            </Button>
          )}
        </div>

        <Switch
          id="media-mute-music"
          checked={muteAudio}
          onCheckedChange={setMuteAudio}
          label="Mute music"
          description="Export silent video for TikTok/Reels audio"
        />
      </div>
    </Accordion>
  );
}

export function SubtitlesSection() {
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const subtitles = useEditorStore((s) => s.subtitles);
  const setSubtitles = useEditorStore((s) => s.setSubtitles);

  const activePreset = customPreset ?? getPresetById(presetId);

  return (
    <Accordion title="Subtitles">
      <div className="space-y-2.5">
        {subtitles.map((cue, idx) => (
          <div
            key={idx}
            className="p-2.5 rounded-[10px] bg-[#141414] border border-[#1F1F1F] space-y-2"
          >
            <div className="flex items-center gap-2">
              <Input
                value={cue.text}
                aria-label={`Subtitle line ${idx + 1}`}
                onChange={(e) => {
                  const next = [...subtitles];
                  next[idx] = { ...cue, text: e.target.value };
                  setSubtitles(next);
                }}
              />
              <Button
                variant="icon"
                size="sm"
                aria-label={`Remove subtitle ${idx + 1}`}
                onClick={() =>
                  setSubtitles(subtitles.filter((_, i) => i !== idx))
                }
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                value={cue.startMs}
                min={0}
                step={100}
                aria-label={`Subtitle ${idx + 1} start ms`}
                onChange={(e) => {
                  const next = [...subtitles];
                  next[idx] = { ...cue, startMs: Number(e.target.value) };
                  setSubtitles(next);
                }}
              />
              <Input
                type="number"
                value={cue.endMs}
                min={100}
                step={100}
                aria-label={`Subtitle ${idx + 1} end ms`}
                onChange={(e) => {
                  const next = [...subtitles];
                  next[idx] = { ...cue, endMs: Number(e.target.value) };
                  setSubtitles(next);
                }}
              />
            </div>
          </div>
        ))}

        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={() =>
            setSubtitles([
              ...subtitles,
              {
                startMs: 500,
                endMs: Math.min(3500, activePreset.totalDurationMs),
                text: "NEW LINE",
              },
            ])
          }
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
          Add subtitle cue
        </Button>
      </div>
    </Accordion>
  );
}

export function PrivacySection() {
  const anonymizeDollarSize = useEditorStore((s) => s.anonymizeDollarSize);
  const setAnonymizeDollarSize = useEditorStore((s) => s.setAnonymizeDollarSize);

  return (
    <Accordion title="Privacy">
      <Switch
        id="privacy-anonymize"
        checked={anonymizeDollarSize}
        onCheckedChange={setAnonymizeDollarSize}
        label="Anonymize $ size"
        description="Hide dollar amounts while keeping ROI %"
      />
    </Accordion>
  );
}

export function CardModeSection({ hasCutout }: { hasCutout: boolean }) {
  const cardHeroMode = useEditorStore((s) => s.cardHeroMode);
  const transparentCardBg = useEditorStore((s) => s.transparentCardBg);
  const setCardHeroMode = useEditorStore((s) => s.setCardHeroMode);
  const setTransparentCardBg = useEditorStore((s) => s.setTransparentCardBg);

  return (
    <Accordion title="Card mode">
      <div className="space-y-3">
        <SegmentedControl<CardHeroMode>
          ariaLabel="Card hero mode"
          size="sm"
          value={cardHeroMode}
          onChange={setCardHeroMode}
          options={[
            {
              value: "cutout",
              label: "Screenshot cutout",
              disabled: !hasCutout,
            },
            { value: "vector", label: "Styled card" },
          ]}
        />
        {cardHeroMode === "vector" && (
          <Switch
            id="card-borderless"
            checked={transparentCardBg}
            onCheckedChange={setTransparentCardBg}
            label="Transparent backdrop"
            description="Float numbers directly over the edit"
          />
        )}
      </div>
    </Accordion>
  );
}
