"use client";

import { useEffect, useState } from "react";
import { Film, Music, Sparkles } from "lucide-react";
import { loadAssetManifest } from "@/lib/config-loader";
import type { AssetManifest } from "@/lib/schemas";
import { useEditorStore } from "@/lib/store";
import { Button } from "./ui/Button";
import { Skeleton } from "./ui/Skeleton";

export function EditzLibrary() {
  const [manifest, setManifest] = useState<AssetManifest | null>(null);
  const [loading, setLoading] = useState(true);

  const selectedClipPackId = useEditorStore((s) => s.selectedClipPackId);
  const selectedAudioTrackId = useEditorStore((s) => s.selectedAudioTrackId);
  const setSelectedClipPackId = useEditorStore((s) => s.setSelectedClipPackId);
  const setSelectedAudioTrackId = useEditorStore(
    (s) => s.setSelectedAudioTrackId
  );
  const setCenterView = useEditorStore((s) => s.setCenterView);

  useEffect(() => {
    let cancelled = false;
    loadAssetManifest()
      .then((m) => {
        if (!cancelled) setManifest(m);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="w-full max-w-[520px] space-y-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-[520px] h-full overflow-y-auto pr-1 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">Editz Library</h3>
          <p className="text-xs text-[#A3A3A3]">
            Pick a background clip pack or audio track from assets
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCenterView("preview")}
        >
          Back to Preview
        </Button>
      </div>

      {/* Background Clip Packs */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.04em] text-[#A3A3A3]">
          <Film className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Background Clips</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSelectedClipPackId(null)}
            className={`p-3 rounded-[10px] border text-left transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
              selectedClipPackId === null
                ? "bg-[#1C1C1C] border-white"
                : "bg-[#141414] border-[#1F1F1F] hover:bg-[#1C1C1C]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-white">
                Procedural Anime FX
              </span>
              <Sparkles
                className="w-3.5 h-3.5 text-[#A3A3A3] shrink-0"
                strokeWidth={1.5}
              />
            </div>
            <p className="text-xs text-[#6B6B6B] mt-1">
              Built-in speedlines & impact slashes
            </p>
          </button>

          {manifest?.clipPacks.map((pack) => {
            const active = selectedClipPackId === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => setSelectedClipPackId(pack.id)}
                className={`p-3 rounded-[10px] border text-left transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
                  active
                    ? "bg-[#1C1C1C] border-white"
                    : "bg-[#141414] border-[#1F1F1F] hover:bg-[#1C1C1C]"
                }`}
              >
                <div className="text-sm font-medium text-white truncate">
                  {pack.label}
                </div>
                <p className="text-xs text-[#6B6B6B] mt-1">
                  {pack.clips.length} clips · {pack.license}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Audio Tracks */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.04em] text-[#A3A3A3]">
          <Music className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Audio Tracks</span>
        </div>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setSelectedAudioTrackId(null)}
            className={`w-full px-3 py-2.5 rounded-[10px] border text-left flex items-center justify-between transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
              selectedAudioTrackId === null
                ? "bg-[#1C1C1C] border-white"
                : "bg-[#141414] border-[#1F1F1F] hover:bg-[#1C1C1C]"
            }`}
          >
            <div>
              <p className="text-sm font-medium text-white">
                Preset Auto-Sync Synth
              </p>
              <p className="text-xs text-[#6B6B6B]">
                Matches active preset drop timing
              </p>
            </div>
            <span className="text-xs text-[#A3A3A3]">Auto</span>
          </button>

          {manifest?.audioTracks.map((track) => {
            const active = selectedAudioTrackId === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => setSelectedAudioTrackId(track.id)}
                className={`w-full px-3 py-2.5 rounded-[10px] border text-left flex items-center justify-between transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
                  active
                    ? "bg-[#1C1C1C] border-white"
                    : "bg-[#141414] border-[#1F1F1F] hover:bg-[#1C1C1C]"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {track.label}
                  </p>
                  <p className="text-xs text-[#6B6B6B]">
                    {track.bpm} BPM · Drop {(track.dropAtMs / 1000).toFixed(1)}s
                  </p>
                </div>
                <span className="text-xs text-[#A3A3A3] shrink-0">
                  {track.license}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
