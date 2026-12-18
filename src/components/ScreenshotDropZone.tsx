"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { appConfig } from "@/config/app.config";
import { useEditorStore } from "@/lib/store";
import { Button } from "./ui/Button";
import { Spinner } from "./ui/Spinner";

interface ScreenshotDropZoneProps {
  onFileSelected: (file: File) => void;
  onRetry: () => void;
}

const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function ScreenshotDropZone({
  onFileSelected,
  onRetry,
}: ScreenshotDropZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [localDrag, setLocalDrag] = useState(false);

  const status = useEditorStore((s) => s.screenshotStatus);
  const error = useEditorStore((s) => s.screenshotError);
  const meta = useEditorStore((s) => s.screenshotMeta);
  const setScreenshotState = useEditorStore((s) => s.setScreenshotState);

  function handleFile(file: File | null | undefined) {
    if (!file) return;
    if (!ACCEPTED_TYPES.has(file.type)) {
      setScreenshotState(
        "error",
        "Unsupported file type. Use PNG, JPG, or WebP."
      );
      return;
    }
    if (file.size > appConfig.canvas.maxScreenshotBytes) {
      setScreenshotState(
        "error",
        "File exceeds 15 MB limit. Try a smaller screenshot."
      );
      return;
    }
    onFileSelected(file);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setLocalDrag(true);
      }}
      onDragLeave={() => setLocalDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setLocalDrag(false);
        handleFile(e.dataTransfer.files?.[0]);
      }}
      className={`rounded-[14px] bg-[#141414] border border-dashed p-5 transition-colors duration-150 ease-out ${
        localDrag
          ? "border-white"
          : status === "error"
            ? "border-[#F87171]"
            : "border-[#2E2E2E]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {status === "processing" && (
        <div
          className="flex flex-col items-center justify-center py-4 gap-2.5 text-center"
          aria-live="polite"
        >
          <Spinner className="w-5 h-5 text-white" />
          <p className="text-sm font-medium text-white">
            Reading PnL & cutting out card
          </p>
          <p className="text-xs text-[#6B6B6B]">Running locally in browser</p>
        </div>
      )}

      {(status === "success" || status === "partial") && meta && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={meta.thumbUrl}
              alt="Uploaded PnL screenshot thumbnail"
              className="w-11 h-11 rounded-[8px] object-cover border border-[#2E2E2E] shrink-0 bg-black"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {meta.name}
              </p>
              <p className="text-xs text-[#A3A3A3]">
                {status === "partial"
                  ? "Partial read — check highlighted fields"
                  : "Ready"}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            Replace
          </Button>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-3 text-center py-2" role="alert">
          <p className="text-sm text-[#F87171]">
            {error ||
              "Couldn't read this screenshot. Try a sharper crop or enter it manually."}
          </p>
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onRetry}
            >
              Retry
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              Browse files
            </Button>
          </div>
        </div>
      )}

      {status === "idle" && (
        <div className="flex flex-col items-center justify-center text-center gap-3 py-2">
          <Upload
            className="w-5 h-5 text-[#A3A3A3]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-sm font-medium text-white">
              Paste or drop your PnL screenshot
            </p>
            <p className="text-xs text-[#6B6B6B]">
              Ctrl/Cmd+V anywhere · PNG, JPG, WebP up to 15 MB
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => inputRef.current?.click()}
            className="min-h-[36px]"
          >
            Browse files
          </Button>
        </div>
      )}
    </div>
  );
}
