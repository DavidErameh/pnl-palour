# Production Launch Plan — pnlpalour

Status: Draft for execution
Target host: Vercel (existing `vercel.json`), Next.js 16 App Router
Launch definition: a public landing page at `/` with a "Create" CTA that opens the studio at `/create`; there a real user can upload a PnL screenshot or enter a trade, pick a working anime edit, preview it accurately, and export a playable MP4 with real data and no misleading claims.

---

## 1. Current state

Working and verified:

- `npm run typecheck`, `npm run lint`, `npm run build` pass.
- Editz Library renders correctly as a 3-column scrolling feed with all 27 clips committed.
- Core render/export pipeline exists: canvas renderer, WebCodecs exporter, ffmpeg fallback, OCR, wallet history routes.
- COOP/COEP headers are configured so `SharedArrayBuffer` works for ffmpeg.wasm.

Not production-ready:

- The app defaults to **mock data** unless `?mock=off` is in the URL; sample placeholder values leak into real inputs.
- Preview and export are not in parity (QR missing from export, shared `<video>` element, un-synced timeline/audio, audio not trimmed).
- Export fallback can exhaust browser memory and depends on runtime CDN downloads.
- PnL verification is overstated (hard-coded SOL price, approximate Hyperliquid reconstruction marked "Verified on-chain").
- 121.5 MB of likely unlicensed third-party clips are committed in `public/assets` and loaded eagerly.
- API routes have unbounded in-memory caches/rate limits, and `/api/parse-pnl` is unauthenticated and unwired.
- No public landing page: the editor is served directly at `/`, so first-time visitors land in the tool with no marketing context or clear "Create" entry point.
- No automated tests or CI.

---

## 2. Launch blockers (P0 — must ship before public launch)

| # | Blocker | Why it blocks launch |
|---|---------|----------------------|
| P0-1 | Default mock mode + sample placeholder leakage | Real users receive fabricated PnL/handle/dollar values |
| P0-2 | Clip licensing / provenance | Publicly redistributing TikTok-downloaded clips (`snaptik_*`) is a legal/takedown risk |
| P0-3 | Preview vs export parity | Exports are missing QR, can drift out of sync, and can be corrupted by concurrent preview playback |
| P0-4 | Export reliability + crash risk | ffmpeg fallback buffers hundreds of full-res PNGs in MEMFS; WebCodecs silently drops audio or falls back |
| P0-5 | Truthfulness of "Verified on-chain" | Solana uses `$180` SOL and incomplete swap accounting; Hyperliquid PnL is reconstructed/approximate |
| P0-6 | Event-handling / media-state bugs | Auto-select makes Procedural unselectable; stale audio/cutout after switching inputs; reset is incomplete |
| P0-7 | Backend hardening | Public API routes need bounded rate limits, validation, caching, and no unauthenticated paid proxy |
| P0-8 | No landing page / public "Create" entry point | Visitors hit the editor directly at `/`; production needs a marketing landing page at `/` that routes users to the studio at `/create` |

---

## 3. Phased implementation plan

### Phase 0 — Scope, legal, and launch guardrails (0.5–1 day)

- [ ] Decide launch scope: **v1 = local OCR + manual entry + Hyperliquid verification**; Solana wallet lookup enabled only if `HELIUS_API_KEY` is configured with an honest "estimated" label.
- [ ] Resolve clip licensing: replace `snaptik_*` clips with owned/licensed/commissioned edits, or remove the library at launch and ship BYO-video mode. Record license terms/source per asset in `public/assets/manifest.json` (`source`, `license`, `attribution`).
- [ ] Pick a real production domain and set `NEXT_PUBLIC_APP_URL` (not localhost).
- [ ] Lock the information architecture: marketing landing page at `/`, editor studio at `/create`; every primary CTA labeled "Create" links to `/create`.
- [ ] Write minimal Terms/Privacy/Disclaimer copy: screenshots processed locally, wallet addresses are public chain data, PnL/estimates are informational, not financial advice.
- [ ] Confirm Vercel plan limits for function duration (current `vercel.json` uses `maxDuration: 15`).
- [ ] Define launch success criteria and go/no-go checklist (Section 7).

Deliverable: scope locked, asset licensing decision made, domain reserved.

---

### Phase 1 — Remove fake-by-default behavior and data leaks (1–2 days)

Files: `src/lib/mocks/pnl-mocks.ts`, `src/lib/store.ts`, `src/app/page.tsx`, `src/components/*Form.tsx`, `src/components/ScreenshotDropZone.tsx`, `src/lib/ocr/worker.ts`.

- [ ] Make real mode the default. Replace `?mock=off` with an explicit opt-in demo (`?demo=1` or a visible "Try demo" button). Show a persistent "Demo data" badge whenever demo data is active.
- [ ] Remove sample-value fallbacks from real input paths:
  - Initial `fields` in the store should be empty strings, not `sampleValues`.
  - `applyScreenshotFields()` and `selectWalletTrade()` must only merge detected values; missing fields stay empty.
  - `setPlatform()` must not overwrite entered fields with sample values. If a platform change must reset, prompt first and preserve values that map to the same keys.
- [ ] Fix partial-data validation in `page.tsx` (`isPartial`): include `pnlUsd`, `invested`, `entryPrice`, `ticker`; block export when required values are missing and highlight the exact missing inputs.
- [ ] Fix editable OCR results: allow correcting inferred platform/fields without wiping the rest; display per-field confidence only when it comes from a real signal, not a single global OCR score.
- [ ] Ensure `handleProcessScreenshot` has a request ID/cancellation guard, clears old cutout/fields on new upload, revokes `thumbUrl` object URLs, and cannot overwrite newer input with a late result.
- [ ] Add `try/finally` cleanup for BYO video/audio object URLs and race-safe `loadeddata` handlers.

Acceptance: fresh `/create` uses real OCR; uploading a screenshot with missing values never shows `+$1.78K`, `ZOL`, or `@trader`; demo mode is clearly labelled and opt-in; typecheck/lint/build pass.

---

### Phase 2 — Single source of truth for project timeline, media, and render state (2–3 days)

Files: `src/app/page.tsx`, `src/components/PreviewCanvas.tsx`, `src/components/CenterStage.tsx`, `src/components/ExportPanel.tsx`, `src/lib/renderer/render-frame.ts`, `src/lib/export/webcodecs-export.ts`, new shared helpers (e.g. `src/lib/project/`).

Key changes:

1. **Central preset resolver**
   - Create one helper, e.g. `resolveProjectPreset(preset, clipDurationMs)` that returns the final preset with `totalDurationMs`, `dropAtMs`, phases, cut markers, and subtitle/FX windows scaled or clamped consistently.
   - Use it everywhere; delete the four duplicated clones in `page.tsx`, `CenterStage.tsx`, `ExportPanel.tsx`, and `PreviewCanvas.tsx`.
   - Rule: all timed events are expressed as fractions of project duration or validated `<= totalDurationMs`, so short clips never lose the drop and long clips never get stale pacing.
   - If beat-synced editing is a marketed feature, detect beats from the selected clip/audio and generate timing from real markers; otherwise label timing as preset-based, not beat-synced.

2. **Single render-state builder**
   - Create one `buildRenderState(...)` used by both preview and export, including QR canvas, background, FX, subtitles, watermark, and safe zones.
   - Fixes QR missing from export and prevents preview/export divergence.

3. **Media lifecycle**
   - Export must use its own hidden `<video>` element (or fully pause and take ownership of the element) so preview playback, library hover playback, and export never share a seek target.
   - Pause preview on export start; resume only if it was playing before.
   - Fix `selectEdit(null)` auto-selection: the effect should only auto-select once on first trade arrival, not whenever `selectedEditId` is null. Procedural must be a valid persistent choice.
   - Clear `audioBuffer`/video refs immediately when switching edits; if decode fails, fall through to procedural synth instead of returning early on `selectedEditId`.
   - Preview loop: derive audio/video playback from the same timeline clock; restart or re-seek sources on wrap/scrub instead of relying on independent `loop` clocks.
   - Fix timeline duration source of truth (preset vs actual clip length) and keep preview/export seek logic in one function that awaits `seeked`/`requestVideoFrameCallback` with a timeout and visible error.

4. **Audio correctness**
   - Trim audio to `preset.totalDurationMs` (with offset) in WebCodecs export.
   - Check `AudioEncoder`/AAC support with `AudioEncoder.isConfigSupported`; if unsupported, fall back to an explicit video-only export warning or ffmpeg path, never silently drop audio.
   - Ensure mute/watermark/tier settings are read from one consistent snapshot at export start.

Acceptance: export is byte-for-byte consistent with preview content (including QR/watermark); short/long clips pace correctly; HTML `<video>` and audio stay aligned across loops and scrubbing; procedural mode works before and after data is present.

---

### Phase 3 — Production-grade export pipeline (2–4 days)

Files: `src/lib/export/webcodecs-export.ts`, `src/lib/export/export-pipeline.ts`, `src/lib/export/ffmpeg-fallback.ts`, `src/components/ExportPanel.tsx`, `src/components/ExportProgress.tsx`.

- [ ] **WebCodecs hardening**
  - Check `VideoEncoder.isConfigSupported` for the chosen codec/resolution/fps; select the best supported profile and show expected quality.
  - Add proper encoder backpressure and await `dequeue` events; close encoders in `finally`; abort checks during flush/mux.
  - Keep frames in a dedicated export path using an offscreen/hidden canvas or worker; cache static layers (procedural background, grain base) instead of redrawing 84 speedlines per frame.
  - Stream output/no unbounded memory growth; verify 60fps config is honored only when available.
- [ ] **ffmpeg fallback rework**
  - Self-host pinned ffmpeg core/wasm under `public/ffmpeg/` (no unpkg runtime dependency; add integrity/version check and loading state).
  - Stop rendering full-res PNGs for every frame into MEMFS: use JPEG or chunked batches, write/delete incrementally, cap retained frames, and clean up with `finally`.
  - Respect selected fps, resolution, bitrate, and project duration; add `-shortest`; check `ffmpeg.exec` exit code; support cancel and cleanup.
  - Only invoke fallback when the browser cannot do WebCodecs, or surface a clear error instead of silently restarting a long export.
- [ ] **UX**
  - Show encoder used ("WebCodecs" vs "Compatibility mode"), progress, ETA, cancel button, and a real error state with retry guidance.
  - Disable editing/export during export; handle tab backgrounding/visibility changes (timers/encoders may throttle).
  - Ensure the mobile export bar shows accessible text while loading (don't replace its label with only a spinner).

Acceptance: 20s 1080p export succeeds on desktop Chrome/Edge and modern Safari/Firefox (or honest unsupported message); 720p30 on mid-range hardware completes without tab crash; cancel works within 1s; memory stays bounded; audio never outlasts video.

---

### Phase 4 — Truthful data and backend hardening (2–3 days)

Files: `src/lib/history/hyperliquid-trades.ts`, `src/lib/history/solana-pnl.ts`, `src/app/api/verify/hyperliquid/route.ts`, `src/app/api/history/solana/route.ts`, `src/app/api/parse-pnl/route.ts`, `src/lib/ocr/worker.ts`, `src/config/platforms.config.ts`.

- [ ] **Hyperliquid**
  - Paginate fills/closed positions; reconstruct cost basis from actual entry lots, not `notional - netPnl`.
  - Handle partial closes and side correctly; do not present unrealized open positions as closed trades.
  - Replace the `"PERP"` leverage placeholder with actual leverage or hide it.
  - Verify fills response (`fillsRes.ok`) and surface upstream failure instead of returning empty trades.
- [ ] **Solana**
  - Fetch a real SOL/USD price (e.g. CoinGecko/Coinbase/Birdeye, hourly cached) and include fees; stop treating transfer-in without swap as zero-cost.
  - Base `verified` on completeness: only show verified for fully matched on-chain trades; otherwise show "Estimated from on-chain activity".
  - Gracefully hide/disable Solana lookup when `HELIUS_API_KEY` is absent; add env validation at startup.
- [ ] **OCR**
  - Improve PnL extraction: prioritize labeled PnL/ROI matches near known UI regions; avoid first-`%`/first-`$` heuristics picking equity/fees.
  - Add Tesseract confidence thresholds and reject low-confidence parses rather than prefilling wrong data.
  - Self-host tesseract core/langdata under `public/` (remove jsDelivr runtime dependency) or document network requirement.
  - Platform detection: allow manual override in the screenshot flow without discarding fields.
- [ ] **API security/ops**
  - Replace module-level `Map` rate limits/caches with bounded TTL storage (Upstash Redis/Vercel KV) or at minimum strict size/TTL eviction; key on platform-provided client IP headers.
  - Validate inputs (address regex, length, chain allowlist); add size limits and timeouts on all upstream fetches.
  - `/api/parse-pnl`: either remove it for v1 or wire it to the client behind `NEXT_PUBLIC_ENABLE_CLOUD_OCR`, add auth-origin checks/rate limits, cap payload (< 5 MB after client downscale), validate output schema, and use header-based API keys.
  - Add consistent JSON error responses and do not leak upstream bodies.
- [ ] **Verification UI**
  - Align badges across card renderer, wallet panel, and trade list. Only render "Verified on-chain" where full verification exists; use "On-chain · estimated" otherwise.
  - Remove or implement dead config (`logoPath` files, clip/audio pack ids, PostHog, referral links) before launch.

Acceptance: API routes are rate-limited, bounded in memory, and fail safely; wallet data labels match actual data quality; missing env keys disable the feature with clear UI; no unauthenticated paid proxy remains.

---

### Phase 5 — Public landing page and `/create` route (1–2 days)

Files: `src/app/page.tsx` (new server-rendered landing page), `src/app/create/page.tsx` (current studio moved here), `src/app/layout.tsx`, `src/components/landing/*`, `src/app/sitemap.ts`, `src/app/robots.ts`, `next.config.ts` (redirects if needed).

- [ ] **Route restructure**
  - Move the current editor page from `/` to `/create` without changing its behavior; `/` becomes the public marketing landing page.
  - Keep the studio client-only at `/create`; do not mount canvas/OCR/editor bundles on `/`.
  - Add permanent redirects (308) for any alias paths (e.g. `/studio`, `/editor` → `/create`); confirm `/` and `/create` both work on hard refresh and browser back/forward in production.
  - Brand/header navigation from `/create` returns to `/` without wiping the persisted draft; the Zustand store persists in `localStorage` so users can continue where they left off.
- [ ] **Landing page structure and content**
  - Sticky nav: brand wordmark, anchor links (Features, How it works, Editz Library/Preview), and a primary **Create** button linking to `/create`; responsive mobile menu.
  - Hero: clear H1 value proposition ("Turn your crypto PnL into anime edits"), one-line subcopy, primary **Create** CTA → `/create`, secondary "See how it works" anchor. Show a lightweight 9:16 edit preview (optimized poster image or short lazy clip — no heavy autoplay above the fold).
  - 3-step "How it works": 1) Upload a PnL screenshot or enter a trade, 2) Pick an anime edit, 3) Export an MP4 for TikTok/Reels/Shorts.
  - Features grid covering local screenshot OCR, wallet verification (with honest verification wording), anime edits/filters, safe-zone guides, 720p/1080p export, and BYO video/audio.
  - Final CTA section with **Create your edit** → `/create`; footer with Terms, Privacy, Disclaimer, contact, and copyright.
  - Only use real stats/testimonials; do not invent social proof.
- [ ] **CTA behavior**
  - Use `next/link` for all Create/Start/Open Studio CTAs (nav, hero, features, footer) pointing to `/create`; target touch height ≥44px, visible focus styles, and clear accessible names.
  - Default CTAs open normal real mode; if a `?demo=1` demo link is shared, carry it through explicitly and label it.
  - Optionally change the CTA label to "Continue creating" when a saved draft exists, but it must still route to `/create`.
  - Track `landing_create_click` with CTA placement if analytics is enabled.
- [ ] **SEO, performance, and accessibility**
  - `/` metadata: title, description, canonical, Open Graph/Twitter image and favicon; add `sitemap.ts` and `robots.ts`; give `/create` distinct metadata or deliberate `noindex` (document the choice).
  - Server-render hero copy and CTAs for fast LCP; optimize landing images/clips (poster + `preload="none"`/lazy, fixed dimensions to avoid CLS). Verify `/` does not download editor JS/chunks.
  - Semantic landmarks/headings, alt text for preview visuals, skip-to-content link, keyboard-operable mobile menu, reduced-motion handling, and responsive layout from 360px up.
- [ ] **Tests**
  - Playwright: visit `/` → see landing headline → click **Create** → assert URL `/create` → run a minimal manual-entry/export path to confirm the studio still works; also verify direct navigation to `/create` and back navigation preserve UI state.
  - Verify mobile menu and keyboard activation of all CTAs; run Lighthouse on `/` (target mobile ≥90, LCP <2.5s).

Acceptance: `/` is a fast, accessible, server-rendered landing page with a working **Create** CTA to `/create`; the studio at `/create` behaves exactly as before; drafts persist across navigation; aliases redirect; SEO/OG metadata exists; landing loads no editor bundle; E2E tests pass.

---

### Phase 6 — Media delivery, feed performance, and assets (1–2 days)

Files: `public/assets/manifest.json`, `src/components/EditzLibrary.tsx`, `src/components/PreviewCanvas.tsx`, `next.config.ts`.

- [ ] Move large MP4s out of the Git repo to object storage/CDN (Vercel Blob, Cloudflare R2, S3+CloudFront) or at minimum transcode to smaller web-optimized MP4/WebM renditions (720p, ~2–4 Mbps, faststart) and keep the 39 MB clip from being a default.
- [ ] Add poster thumbnails (generated on build/upload) and use `preload="none"` + IntersectionObserver to load/play only visible hovered cards. Do not mount 27 video elements eagerly.
- [ ] Pause and release videos on unmount/scroll-out; avoid fetching full media for tiles that are never viewed.
- [ ] Fix font rendering in canvas: load the actual Inter weights used (800/900) via local files/FontFace and use the real family name in canvas; wait on `document.fonts.ready` before rendering/export.
- [ ] Verify license metadata for every asset in the manifest; remove unlicensed files from Git history if required by the licensing decision.

Acceptance: initial library view does not download dozens of full videos; posts load on demand; repo/deploy size reduced; canvas text matches UI font; all asset entries have source + license.

---

### Phase 7 — Store, UI, accessibility, and polish (1–2 days)

Files: `src/lib/store.ts`, `src/components/ui/*`, `src/components/CustomizeAccordion.tsx`, `src/components/TopBar.tsx`, `src/app/layout.tsx`, `src/app/globals.css`.

- [ ] Store correctness:
  - Coalesce field/subtitle edits in history (commit on blur/debounce), keep 20-slot history meaningful, add undo/redo UI or remove unused undo.
  - Complete `resetAll` including edit selection, fit mode, clip/audio ids, BYO media, audio buffer, page-level refs, preview mute.
  - Decouple mood from style preset selection and PnL edits; one explicit source per state.
  - Add persisted-state schema version + migration/validation so old localStorage cannot crash on `PLATFORMS[platformId]`.
- [ ] Rendering/layout:
  - Clip card/subtitle content to safe zones in transparent-card mode too; add max-width/truncation and font-fit floors for ticker/PnL/handle/footer; handle header badge collisions.
  - Correct left-shifted safe-zone card center if intended, or document the right-side action-column rationale; verify TikTok/Reels/Universal zones on real screenshots.
  - Apply monochrome/contrast FX only to intended layers or verify it does not degrade card/text legibility.
- [ ] Accessibility:
  - Focus trap + restore + scroll lock for Drawer/BottomSheet/Popover; `aria-expanded`/controls wiring; arrow-key roving tabindex for SegmentedControl.
  - Visible focus on Slider thumb; ≥44px touch targets on mobile; label loading buttons; don't fire global shortcuts while typing in inputs/contentEditable or while overlays are open; guard IME composition.
  - Paste/drop handlers should not hijack paste into form fields.
- [ ] Branding/docs cleanup: unify `pnlpalour` naming across package/store keys/docs; set metadata/OG image/favicon; update README/FRONTEND to match reality; remove default Next SVGs and stray root capture video from working tree.

Acceptance: reset truly resets to a clean studio; keyboard-only user can reach/close overlays; long strings never overflow cards; persisted old state migrates safely.

---

### Phase 8 — Testing, CI, and QA matrix (1–2 days, overlaps phases 1–7)

- [ ] Add test tooling (Vitest + Playwright or equivalent) and a `test` script.
- [ ] Unit tests:
  - Preset resolver timing for short/equal/long clips.
  - PnL reconstruction (Hyperliquid partial closes/fees, Solana swaps/fees/price).
  - OCR field extraction and normalization/validation.
  - Store transitions: platform switch, reset, edit/procedural selection, history coalescing.
  - Audio trim/duration math.
- [ ] E2E (Playwright, Chromium first): land on `/` → click **Create** → `/create` → demo off → manual trade or screenshot → select edit → customize → export 720p → assert MP4 downloads, duration/audio/video metadata valid, QR present when enabled.
- [ ] Landing checks: CTA links, nav anchors, mobile menu, `/` bundle contains no editor chunks, metadata/OG tags, sitemap/robots, keyboard navigation, and alias redirects.
- [ ] Add GitHub Actions CI: `npm ci`, typecheck, lint, unit tests, build on PRs; require green before merge/deploy.
- [ ] Manual QA matrix:
  - Desktop: Chrome, Edge, Firefox, Safari (latest and one prior).
  - Mobile: iOS Safari, Android Chrome (preview, library scroll, export/mobile bar).
  - Inputs: PNG/JPG/WebP, corrupt file, >15 MB, non-image drop, paste in input, no-audio video, missing env keys, offline/CDN blocked.
  - Export: 720p/1080p, mute on/off, watermark on/off, cancel mid-export, tab backgrounding.
- [ ] Performance pass: Lighthouse on `/` (mobile + desktop) and `/create`, cold load and interaction; confirm feed scroll stays smooth; measure export time and memory for 720p and 1080p.
- [ ] Security/API checks: rate-limit behavior, malformed addresses, oversized payloads, upstream timeout, no secrets in client bundle (`grep` built assets for keys).

Acceptance: CI green on `main`; E2E export passes in Chromium; no P0/P1 bugs open in the QA matrix.

---

### Phase 9 — Production deployment and launch (launch day)

1. **Environment & secrets (Vercel dashboard, Production scope)**
   - Required: `NEXT_PUBLIC_APP_NAME=pnlpalour`, `NEXT_PUBLIC_APP_URL=https://<production-domain>`
   - Recommended/optional (only if features enabled):
     - `NEXT_PUBLIC_ENABLE_WATERMARK=true`, `NEXT_PUBLIC_WATERMARK_TEXT=@pnlpalour`
     - `NEXT_PUBLIC_MAX_EXPORT_FPS=60` (or `30` for conservative first launch)
     - `NEXT_PUBLIC_ENABLE_HYPERLIQUID_VERIFY=true`, `HYPERLIQUID_INFO_API_URL`
     - `HELIUS_API_KEY` (server-only; required for Solana wallet)
     - Cloud OCR: `NEXT_PUBLIC_ENABLE_CLOUD_OCR`, `OCR_PROVIDER`, `OCR_API_KEY`, `OCR_MODEL` (server-only key)
     - PostHog/referral links only if actually implemented
   - Confirm no secret is prefixed with `NEXT_PUBLIC_`. Confirm Preview environments do not hit production APIs/keys unnecessarily.
2. **Deploy**
   - Merge to `main` with CI green; confirm Vercel build uses `npm run build` and Node 20+.
   - Confirm `vercel.json` function `maxDuration` values are allowed on the current plan; add Solana route timeout.
   - Bind custom domain, SSL, www→apex redirect; update `NEXT_PUBLIC_APP_URL` and redeploy if domain changed.
   - Verify headers on production: COOP/COEP (`crossOriginIsolated === true` in console where required), immutable cache on CDN media, HSTS, CSP/frame-ancestors if added.
3. **Post-deploy smoke test (production URL, incognito)**
   - Home landing loads at `/` without console errors; hero, metadata, and mobile layout render; **Create** buttons navigate to `/create`; no broken media or 404 thumbnails.
   - Studio loads at `/create`; Editz feed scrolls and hovers play; direct refresh and browser back/forward work.
   - Upload a real screenshot → real fields populated, no placeholders; platform can be corrected.
   - Manual trade → 720p export → downloaded MP4 plays on desktop + mobile with correct duration, audio, watermark, QR (if enabled).
   - Wallet lookup paths behave per env configuration (Hyperliquid real; Solana enabled only with key, labelled estimated).
   - API rate limit returns 429; invalid inputs return 400 without stack traces.
   - Check Vercel function logs, browser console, and error tracking.
4. **Rollback plan**
   - Keep previous Vercel deployment ready for instant rollback (`vercel rollback` or dashboard promote).
   - Tag release (`v0.1.0`); document any env change required to roll back.
5. **Post-launch (first 72 hours)**
   - Monitor Vercel function errors/timeouts, rate-limit events, export failures, Core Web Vitals.
   - Collect user reports via a visible feedback link; triage within a 24h hotfix SLA for export/upload failures.

---

## 4. Suggested execution order and effort

| Order | Phase | Effort | Gate |
|-------|-------|--------|------|
| 1 | Phase 0 Scope/legal | 0.5–1 d | Domain reserved; clip licensing decision documented |
| 2 | Phase 1 Real data by default | 1–2 d | No mock/sample leakage on `/create` |
| 3 | Phase 2 Timeline + render-state parity | 2–3 d | Preview/export consistency tests pass |
| 4 | Phase 3 Export pipeline | 2–4 d | 720p/1080p export succeeds and cancels cleanly |
| 5 | Phase 4 Data truth + API hardening | 2–3 d | Verified labels accurate; routes bounded/limited |
| 6 | Phase 5 Landing page + `/create` route | 1–2 d | `/` landing CTA routes to working `/create` studio; no editor JS on `/` |
| 7 | Phase 6 Media delivery/performance | 1–2 d | Feed lazy-loads; assets licensed/CDN-hosted |
| 8 | Phase 7 Store/UI/a11y polish | 1–2 d | Reset/undo/overlays/long-text checks pass |
| 9 | Phase 8 Tests + CI | 1–2 d (overlapped) | CI green, E2E landing→studio→export green |
| 10 | Phase 9 Deploy + smoke + launch | 0.5 d | Go/no-go checklist complete |

Total realistic effort: ~9–16 focused working days; Phases 2/3 are the critical path and highest risk. Phase 5 (landing) can run in parallel with Phases 2–4 once the `/create` route split is agreed.

---

## 5. Go/no-go checklist

- [ ] No mock/sample values can appear in a real export.
- [ ] `/` is a real landing page with a working "Create" CTA that routes to `/create`; the studio works on direct navigation, refresh, and back/forward.
- [ ] Landing page is mobile-responsive, keyboard accessible, server-rendered with SEO/OG metadata, and loads no editor JS bundles.
- [ ] All launch clips are owned/licensed, with metadata recorded; landing visuals use licensed media only.
- [ ] Preview and export produce identical content (QR, overlay, watermark, safe zones).
- [ ] Export works and is tested on supported browsers; unsupported browsers show a clear message.
- [ ] Audio duration <= video duration; preview/export stay in sync after scrub/loop.
- [ ] "Verified on-chain" appears only where verification is genuinely complete; estimates are labelled.
- [ ] API routes have bounded rate limits/caches, input validation, timeouts, and no unauthenticated paid proxy.
- [ ] CI (typecheck, lint, tests, build) is green and Vercel production deploy is verified.
- [ ] Production domain has correct `NEXT_PUBLIC_APP_URL`, env vars, headers, and HTTPS.
- [ ] Rollback path and monitoring are in place.

---

## 6. Explicitly out of scope for v1 (post-launch backlog)

- Server-side/cloud rendering queue for very old/low-power devices.
- Account system, saved projects, or cloud storage.
- Full marketing site beyond the single landing page (blog, pricing page, docs portal, waitlist).
- Real-time multi-track timeline editor.
- Full affiliate/referral monetization and PostHog funnels (only wire if intentionally launched).
- Additional PnL platforms beyond the currently supported set.
- Automated beat detection / true audio-reactive sync if not required for v1 messaging.
