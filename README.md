# Ridhan Nur Fauzie — Portfolio

Personal website of Ridhan Nur Fauzie, System Engineer in Tangerang, Indonesia.

Live website: https://ridhan354.github.io/

Interactive 3D infrastructure, Nextcloud storage, Euro Office document collaboration, Nextcloud Talk on-premises meetings, and Zimbra email. Includes English/Indonesian copy, animated project details, and responsive desktop/mobile layouts.

## Run locally

```bash
python3 serve.py
```

Open http://localhost:5173. No build step, Node.js, API key, or external runtime CDN is required. All fonts and Three.js modules are served locally. GitHub Pages publishes this static website from the repository root.

The 3D models and interface previews are conceptual portfolio illustrations. Contact links open an email client. No CV download is provided.

## Source

- `index.html`: page structure.
- `src/`: styling, translations, interactions, and original procedural 3D models.
- `assets/`: fonts, font licenses, and favicon.
- `vendor/`: Three.js 0.181.2, OrbitControls, and MIT license.
- `tests/`: Python Playwright browser checks (development only).

Three.js is MIT licensed. Space Grotesk and DM Sans are distributed under the SIL Open Font License; license texts are included.
