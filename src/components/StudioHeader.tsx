"use client";

import { RotateCcw, Undo2, Download, Sparkles } from "lucide-react";
import { appConfig } from "@/config/app.config";
import { useEditorStore } from "@/lib/store";

interface StudioHeaderProps {
  onOpenExport: () => void;
}

const STEPS = [
  { id: 1 as const, label: "1. Ingest" },
  { id: 2 as const, label: "2. Style & FX" },
  { id: 3 as const, label: "3. Safe-Zone & Export" },
];

export function StudioHeader({ onOpenExport }: StudioHeaderProps) {
  const activeStep = useEditorStore((s) => s.activeStep);
  const setActiveStep = useEditorStore((s) => s.setActiveStep);
  const historyLen = useEditorStore((s) => s.history.length);
  const undo = useEditorStore((s) => s.undo);
  const resetAll = useEditorStore((s) => s.resetAll);

  return (
    <header className="border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold tracking-tight text-zinc-100 text-sm sm:text-base">
              {appConfig.brand.name}
            </span>
            <span className="hidden md:inline-block ml-2 text-xs text-zinc-500 font-mono">
              9:16 ANIME PNL STUDIO
            </span>
          </div>
        </div>

        {/* 3-Step Studio Stepper */}
        <nav className="hidden sm:flex items-center bg-zinc-900/90 border border-zinc-800 rounded-lg p-1 gap-1">
          {STEPS.map((step) => {
            const active = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  active
                    ? "bg-emerald-500 text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60"
                }`}
              >
                {step.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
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
            onClick={onOpenExport}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs sm:text-sm transition-colors shadow-lg shadow-emerald-500/20"
          >
            <Download className="w-4 h-4" />
            <span>Export MP4</span>
          </button>
        </div>
      </div>

      {/* Mobile Stepper */}
      <div className="sm:hidden flex border-t border-zinc-800/80 bg-zinc-950 px-2 py-1.5 gap-1">
        {STEPS.map((step) => {
          const active = activeStep === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setActiveStep(step.id)}
              className={`flex-1 py-1.5 rounded text-[11px] font-semibold ${
                active
                  ? "bg-emerald-500 text-zinc-950"
                  : "text-zinc-400 bg-zinc-900"
              }`}
            >
              {step.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
