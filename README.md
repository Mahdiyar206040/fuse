# FUSE Messenger

A gaming-first messaging platform concept and public landing page.

## Current scope
- Responsive FUSE introduction / landing page
- Original supplied FUSE mark, preserved and optimized for web display
- Dark neon visual system inspired by gaming culture
- Animated product preview, feature sections, scroll reveals, and mobile navigation

## Run locally
Open `index.html` in a browser or serve this directory with any static file server.

## Project files
- `index.html` — page structure and content
- `styles.css` — responsive visual system and motion
- `script.js` — logo loading and UI interactions
- `assets/fuse-logo.webp.b64` — optimized WebP logo stored as base64 text and decoded in the browser

The Django backend now includes session-based messaging, server/channel workspaces, Google OAuth, email-first registration with verification codes, password login/reset, and optional Google-account email activation. Configure SMTP before using email verification or activation in production.

See [backend/README.md](backend/README.md) for backend setup and the Google OAuth redirect URI.
