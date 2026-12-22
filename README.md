# pnl-palour

**pnlpalour** — Turn crypto trading PnL cards and screenshots (Axiom, MEXC Spot & Futures, Hyperliquid, fomo, GMGN/BasedBot) into beat-synced, native **9:16 (1080×1920)** anime/AMV-style edits ready for TikTok and Instagram Reels.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the landing page, then click **Create** to open the studio at `/create`. The studio works out-of-the-box with **zero API keys**, **zero database**, and **zero uploaded media** using the built-in Procedural Anime/Manga FX & Web Audio synth fallback.

## Dropping In Custom Assets

1. Place cleared 9:16 `.mp4`/`.webm` background loops in `public/assets/clips/`
2. Place royalty-free `.mp3`/`.wav` tracks in `public/assets/audio/`
3. Place optional platform SVG marks in `public/assets/logos/`
4. Update `public/assets/manifest.json` to match your filenames and `dropAtMs` timings.
