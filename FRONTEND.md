# PnLAnime v3 — Frontend Guide

## 1. Design Tokens

Defined as CSS variables in `src/app/globals.css` and Tailwind theme extensions in `tailwind.config.ts`:

| Token | Value | Usage |
| --- | --- | --- |
| `--bg-base` | `#000000` | Page background, center preview backdrop |
| `--bg-panel` | `#0A0A0A` | Left and right side panels, mobile export bar |
| `--bg-surface` | `#141414` | Cards, inputs, trade rows, preview stage |
| `--bg-raised` | `#1C1C1C` | Hover states, popovers, selected trade row |
| `--bg-dark-gray` | `#262626` | Selected segmented tabs, slider/progress tracks |
| `--border-subtle` | `#1F1F1F` | Panel dividers, card outlines |
| `--border-default` | `#2E2E2E` | Inputs, drop zone, preview stage frame |
| `--border-strong` | `#4A4A4A` | Secondary button borders |
| `--text-primary` | `#FFFFFF` | Primary text, active states |
| `--text-secondary` | `#A3A3A3` | Labels, secondary descriptions |
| `--text-muted` | `#6B6B6B` | Hints, timestamps |
| `--profit` | `#4ADE80` | Positive ROI % text only |
| `--loss` | `#F87171` | Negative ROI % text & inline error text |
| `--warning` | `#FBBF24` | Low-confidence OCR dot/border only |

## 2. Component Inventory

- **Layout:** `AppShell` & `TopBar` (`src/components/TopBar.tsx`), `LeftPanel`, `CenterStage`, `RightPanel` (`ExportPanel`), `MobileExportBar`, `BottomSheet`.
- **UI Primitives (`src/components/ui/`):** `Button`, `Input`, `Select`, `SegmentedControl`, `Switch`, `Slider`, `Badge`, `Accordion`, `Tooltip`, `Popover`, `Drawer`, `Skeleton`, `Spinner`, `ProgressBar`, `Toast`, `EmptyState`.
- **Feature Components:** `GlobalDropTarget`, `ScreenshotDropZone`, `DetectedFieldsForm`, `WalletLookup`, `TradeList`, `TradeRow`, `ManualEntryForm`, `PlatformChip`, `VerifiedBadge`, `ConfidenceDot`, `PreviewCanvas`, `TransportBar`, `SafeZoneToggle`, `QualitySelector`, `ExportProgress`, `CustomizeAccordion` (`StyleSection`, `MediaSection`, `SubtitlesSection`, `PrivacySection`, `CardModeSection`).

## 3. Swapping Mocks for Real Services

All frontend data/export calls go through `src/lib/mocks/pnl-mocks.ts` using the contracts in `src/types/ui-contracts.ts`:

- **Testing states via query param:**
  - `?mock=default` (default): 1.5s OCR + 1s wallet fetch, high-confidence Axiom win.
  - `?mock=low_confidence`: highlights ROI % and PnL $ with warning dots.
  - `?mock=loss`: returns a `-88.40%` loss trade and auto-switches to `red-arc-loss`.
  - `?mock=empty_wallet`: triggers the empty wallet state.
  - `?mock=error`: triggers inline error + Retry states.
  - `?mock=off`: runs the real client-side `tesseract.js` OCR, `extractCardCutout`, `/api/verify/hyperliquid`, and `/api/history/solana`.

## 4. Honest Click Counts

- **Screenshot path (Ctrl/Cmd+V):**
  - Paste `Ctrl/Cmd+V` (0 clicks) → preview autoplays → **Click 1:** `Export MP4` (**1 click** total; **2 clicks** if using `Browse files` + system file dialog, or **+1** if confirming a low-confidence field).
- **Wallet path:**
  - Click `Wallet` tab (**Click 1**) → paste address (`Ctrl+V`) → Click `Load trades` (**Click 2**) → top ROI trade preselected & preview autoplays → Click `Export MP4` (**Click 3** total; **4 clicks** if picking a different trade row).
- **Manual path:**
  - Click `Manual` tab (**Click 1**) → select platform skin / type Ticker & ROI % (**Click 2–3**) → Click `Export MP4` (**Click 4** total).

## 5. Manual QA Checklist

- **Desktop (1440×900):** Zero page scroll; Left (360px), Center (flex), Right (340px); `Export MP4` pinned at top right.
- **Tablet & Mobile (<1024px):** Single column; sticky bottom `Export MP4` bar + bottom sheet; all touch targets ≥ 44×44px.
- **States (`?mock=`):** Verify empty, processing/loading, success, partial (`?mock=low_confidence`), error + Retry (`?mock=error`), empty wallet (`?mock=empty_wallet`), >15 MB file rejection, unsupported file type, offline toast, and Export Cancel.
- **Accessibility:** Keyboard navigation on segmented controls, `TradeList` arrow keys, `Space`/`M`/`Ctrl+Enter`/`?` shortcuts, visible focus outlines, `prefers-reduced-motion` honored.
