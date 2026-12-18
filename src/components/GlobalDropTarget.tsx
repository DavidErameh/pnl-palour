"use client";

import { useEffect } from "react";
import { appConfig } from "@/config/app.config";
import { useEditorStore } from "@/lib/store";

interface GlobalDropTargetProps {
  onFileAccepted: (file: File) => void;
  onRejected: (reason: string) => void;
}

const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function GlobalDropTarget({
  onFileAccepted,
  onRejected,
}: GlobalDropTargetProps) {
  const isDraggingOver = useEditorStore((s) => s.isDraggingOver);
  const setIsDraggingOver = useEditorStore((s) => s.setIsDraggingOver);

  useEffect(() => {
    function validateAndEmit(file: File | null | undefined) {
      if (!file) return;
      if (!ACCEPTED_TYPES.has(file.type)) {
        onRejected("Unsupported file type. Use PNG, JPG, or WebP.");
        return;
      }
      if (file.size > appConfig.canvas.maxScreenshotBytes) {
        onRejected("File exceeds 15 MB limit. Try a smaller screenshot.");
        return;
      }
      onFileAccepted(file);
    }

    function onPaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            validateAndEmit(file);
            return;
          }
        }
      }
    }

    function onDragOver(e: DragEvent) {
      e.preventDefault();
      setIsDraggingOver(true);
    }

    function onDragLeave(e: DragEvent) {
      if (e.relatedTarget === null) {
        setIsDraggingOver(false);
      }
    }

    function onDrop(e: DragEvent) {
      e.preventDefault();
      setIsDraggingOver(false);
      const file = e.dataTransfer?.files?.[0];
      validateAndEmit(file);
    }

    window.addEventListener("paste", onPaste);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [onFileAccepted, onRejected, setIsDraggingOver]);

  if (!isDraggingOver) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6 pointer-events-none"
      aria-live="polite"
    >
      <div className="w-full h-full rounded-[20px] border-2 border-dashed border-white/30 flex items-center justify-center">
        <p className="text-xl font-semibold text-white">Drop screenshot</p>
      </div>
    </div>
  );
}
