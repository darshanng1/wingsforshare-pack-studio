# WingsForShare — 3D Packaging Studio

An interactive 3D packaging design website. Pick a pack format, restyle the label live, spin the pack, download a studio PNG, build a brief and send it by email.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production build

```bash
npm run build
npm start
```

To produce a static export in `out/`:

```bash
npm run export
```

## Notes

- The 3D studio uses Three.js procedural geometry and canvas-drawn labels, so there are no external model files to download.
- Briefs are kept in the browser for the current visit; there is no account or database.
- The contact form opens the visitor's email app addressed to `hello@wingsforshare.com`.
