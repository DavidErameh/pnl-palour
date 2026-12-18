"use client";

import { PLATFORMS, type PlatformId } from "@/config/platforms.config";
import { useEditorStore } from "@/lib/store";
import { Input } from "./ui/Input";
import { SegmentedControl } from "./ui/SegmentedControl";
import { Select } from "./ui/Select";

export function ManualEntryForm() {
  const platformId = useEditorStore((s) => s.platformId);
  const fields = useEditorStore((s) => s.fields);
  const setPlatform = useEditorStore((s) => s.setPlatform);
  const setField = useEditorStore((s) => s.setField);

  const platform = PLATFORMS[platformId];
  const platformOptions = (Object.keys(PLATFORMS) as PlatformId[]).map((id) => ({
    value: id,
    label: PLATFORMS[id].displayName,
  }));

  return (
    <div className="space-y-3">
      <Select
        id="manual-platform-select"
        label="Platform skin"
        value={platformId}
        options={platformOptions}
        onChange={(e) => setPlatform(e.target.value as PlatformId)}
      />

      <div className="grid grid-cols-2 gap-3">
        {platform.fields.map((spec) => {
          if (spec.key === "side") {
            return (
              <div key={spec.key} className="space-y-1.5">
                <span className="block text-xs font-medium uppercase tracking-[0.04em] text-[#A3A3A3]">
                  Side
                </span>
                <SegmentedControl
                  ariaLabel="Position side"
                  value={fields.side === "SHORT" ? "SHORT" : "LONG"}
                  onChange={(val) => setField("side", val)}
                  options={[
                    { value: "LONG", label: "Long" },
                    { value: "SHORT", label: "Short" },
                  ]}
                />
              </div>
            );
          }

          if (spec.type === "select" && spec.options) {
            return (
              <Select
                key={spec.key}
                id={`manual-${spec.key}`}
                label={spec.label}
                value={fields[spec.key] ?? spec.options[0] ?? ""}
                options={spec.options.map((o) => ({ value: o, label: o }))}
                onChange={(e) => setField(spec.key, e.target.value)}
              />
            );
          }

          return (
            <Input
              key={spec.key}
              id={`manual-${spec.key}`}
              label={spec.label}
              value={fields[spec.key] ?? ""}
              placeholder={spec.placeholder}
              onChange={(e) => setField(spec.key, e.target.value)}
            />
          );
        })}
      </div>
    </div>
  );
}
