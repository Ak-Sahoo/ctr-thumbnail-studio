# CTR Thumbnail Design Studio

A free, browser-based YouTube thumbnail designer built for Odia, Hindi, and English creators. Everything runs directly in the browser with no backend server and no login required.

## Key Features

- **Multilingual Typography:** Clean rendering for Odia, Hindi, and English with Google Fonts and custom `.ttf` font upload.
- **3D & Curved Text:** Straight and arch/bowl curved text shaping, 3D block extrude depth, neon glow, outlines, pill badges, and one-click mythology text presets.
- **Edge-Feather Blend:** Smooth all-edge feathering, circle/oval radial feather, and directional soft side fades to blend multiple scenes naturally.
- **Multi-Ratio Canvas:** Switch between `16:9` (YouTube Video), `9:16` (Shorts/Reels), and `1:1` (Square Posts) with automatic layer reflow.
- **Transparent PNG & Smart Export:** Transparent canvas support (PNG/WebP) with exact file-size measurement against the YouTube 2 MB limit.
- **CTR Readiness & Feed Preview:** Built-in `12:43` timestamp safe-zone guides, mobile/desktop/168×94/Shorts previews, squint blur & grayscale checks, and A/B visual comparison.
- **Brand Bar & Optional Series Badge:** Timestamp-safe channel signature bar and optional Odia/English episode part badge (automatically hidden on transparent PNG exports).
- **Offline Formulas & Optional AI Script Pack:** Built-in offline title formulas work with no API key. Creators can optionally bring their own Gemini API key (stored locally in the browser) to import `.txt`, `.md`, `.srt`, `.vtt`, or `.json` scripts and generate hooks, titles, description lines, and hashtags.
- **PWA Support:** Installable on mobile and desktop browsers for quick studio access.

## Privacy & Data

- All designs, uploaded images, fonts, and optional API keys stay strictly inside the user's browser (`localStorage` / `IndexedDB`).
- No personal images or API keys are hardcoded or sent to any studio server.
- Use **Backup (.json)** inside Project Settings to save or move projects across devices.

## Tech Stack

- Vanilla HTML, CSS, and JavaScript (client-side only)
- HTML5 Canvas 2D renderer
- Service Worker + Web App Manifest (PWA)
