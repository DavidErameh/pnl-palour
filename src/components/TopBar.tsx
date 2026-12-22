"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { HelpCircle, Settings } from "lucide-react";
import { appConfig } from "@/config/app.config";
import { useEditorStore } from "@/lib/store";
import { Button } from "./ui/Button";
import { Drawer } from "./ui/Drawer";
import { Input } from "./ui/Input";
import { Popover } from "./ui/Popover";
import { Switch } from "./ui/Switch";

interface TopBarProps {
  helpOpen: boolean;
  onHelpOpenChange: (open: boolean) => void;
}

export function TopBar({ helpOpen, onHelpOpenChange }: TopBarProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  const watermarkEnabled = useEditorStore((s) => s.watermarkEnabled);
  const watermarkText = useEditorStore((s) => s.watermarkText);
  const anonymizeDollarSize = useEditorStore((s) => s.anonymizeDollarSize);
  const setWatermarkEnabled = useEditorStore((s) => s.setWatermarkEnabled);
  const setWatermarkText = useEditorStore((s) => s.setWatermarkText);
  const setAnonymizeDollarSize = useEditorStore((s) => s.setAnonymizeDollarSize);
  const resetAll = useEditorStore((s) => s.resetAll);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";
      if (!isTyping && e.key === "?") {
        e.preventDefault();
        onHelpOpenChange(!helpOpen);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [helpOpen, onHelpOpenChange]);

  return (
    <>
      <header className="h-14 shrink-0 border-b border-[#1F1F1F] bg-[#000000] px-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label={`${appConfig.brand.name} home`}
            className="flex items-center gap-2 rounded-lg px-1 py-1 text-white transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span className="text-base font-semibold tracking-tight">
              {appConfig.brand.name}
            </span>
            <span className="hidden rounded-md border border-[#2E2E2E] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#A3A3A3] sm:inline">
              Studio
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Popover
            open={helpOpen}
            onClose={() => onHelpOpenChange(false)}
            trigger={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onHelpOpenChange(!helpOpen)}
                aria-label="Help and keyboard shortcuts"
              >
                <HelpCircle className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Help</span>
              </Button>
            }
          >
            <div className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-white mb-1">How it works</p>
                <ol className="space-y-1 text-[#A3A3A3] list-decimal list-inside">
                  <li>Paste (Ctrl/Cmd+V) a PnL screenshot or fetch a wallet.</li>
                  <li>Preview autoplays in 9:16 with matched mood.</li>
                  <li>Click Export MP4 to download.</li>
                </ol>
              </div>
              <div className="border-t border-[#1F1F1F] pt-2.5 space-y-1.5">
                <p className="font-semibold text-white">Shortcuts</p>
                <ShortcutRow keys="Ctrl/Cmd + V" label="Paste screenshot" />
                <ShortcutRow keys="Space" label="Play / Pause" />
                <ShortcutRow keys="M" label="Mute / Unmute" />
                <ShortcutRow keys="Ctrl/Cmd + Enter" label="Export MP4" />
                <ShortcutRow keys="?" label="Toggle help" />
              </div>
            </div>
          </Popover>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open defaults settings"
          >
            <Settings className="w-4 h-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">Settings</span>
          </Button>
        </div>
      </header>

      <Drawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Default Settings"
      >
        <div className="space-y-5">
          <Switch
            id="settings-watermark"
            checked={watermarkEnabled}
            onCheckedChange={setWatermarkEnabled}
            label="Corner watermark"
            description="Show your handle in the top safe-zone"
          />
          {watermarkEnabled && (
            <Input
              id="settings-watermark-text"
              label="Watermark handle"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder="@pnlpalour"
            />
          )}
          <Switch
            id="settings-anonymize"
            checked={anonymizeDollarSize}
            onCheckedChange={setAnonymizeDollarSize}
            label="Anonymize $ size by default"
            description="Mask dollar PnL and position size; keep ROI %"
          />
          <div className="pt-4 border-t border-[#1F1F1F]">
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                resetAll();
                setSettingsOpen(false);
              }}
            >
              Reset studio to defaults
            </Button>
          </div>
        </div>
      </Drawer>
    </>
  );
}

function ShortcutRow({ keys, label }: { keys: string; label: string }) {
  return (
    <div className="flex items-center justify-between text-[#A3A3A3]">
      <span>{label}</span>
      <kbd className="px-1.5 py-0.5 rounded-[6px] bg-[#1C1C1C] border border-[#2E2E2E] text-[11px] text-white tabular-nums">
        {keys}
      </kbd>
    </div>
  );
}

export function AppShell({
  topBar,
  left,
  center,
  right,
  mobileBar,
}: {
  topBar: ReactNode;
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
  mobileBar: ReactNode;
}) {
  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#000000] text-white">
      {topBar}
      <main className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[360px_minmax(0,1fr)_340px]">
        <aside className="order-1 border-b lg:border-b-0 lg:border-r border-[#1F1F1F] bg-[#0A0A0A] lg:overflow-y-auto p-5">
          {left}
        </aside>
        <section className="order-2 bg-[#000000] flex flex-col items-center justify-center p-5 lg:overflow-hidden min-h-0">
          {center}
        </section>
        <aside className="hidden lg:block order-3 border-l border-[#1F1F1F] bg-[#0A0A0A] overflow-y-auto p-5">
          {right}
        </aside>
      </main>
      {mobileBar}
    </div>
  );
}
