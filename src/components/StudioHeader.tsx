"use client";

import { Download, RotateCcw, SlidersHorizontal, Sparkles, Undo2 } from "lucide-react";
import { appConfig } from "@/config/app.config";
import { useEditorStore } from "@/lib/store";

interface StudioHeaderProps {
  onOpenCustomize: () => void;
  onQuickExport: () => void;
}

export function StudioHeader({
  onOpenCustomize,
  onQuickExport,
}: StudioHeaderProps) {
  const historyLen = useEditorStore((s) => s.history.length);
  const undo = useEditorStore((s) => s.undo);
  const resetAll = useEditorStore((s) => s.resetAll);

  return (
    <header className="border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold tracking-tight text-zinc-100 text-sm sm:text-base">
              {appConfig.brand.name}
            </span>
            <span className="hidden md:inline-block ml-2 text-xs text-zinc-500 font-mono">
              EXPRESS 9:16 ANIME PNL STUDIO
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCustomize}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 text-xs font-semibold transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span>Customize</span>
          </button>
          <button
            type="button"
            onClick={undo}
            disabled={historyLen === 0}
            title="Undo last edit"
            className="p-2 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetAll}
            title="Reset studio to defaults"
            className="p-2 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onQuickExport}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs sm:text-sm transition-colors shadow-lg shadow-emerald-500/20"
          >
            <Download className="w-4 h-4" />
            <span>Export MP4</span>
          </button>
        </div>
      </div>
    </header>
  );
}
