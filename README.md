# AQUAGUARD — Smart Water Access & Community Awareness Platform

A responsive React + TypeScript website for the B.Tech Community Service Project on **Access to Safe Drinking Water** in Rebala Village, Andhra Pradesh.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Production build

```bash
npm run build
npm run preview
```

The deployable static site is generated in `dist/`.

## Features

- Landing page and project dashboard
- Leaflet + OpenStreetMap map with the one GPS reference visible in the report photograph
- Facility explorer for six categories described in the CSP report
- Original fieldwork photo gallery with category filtering and lightbox navigation
- Water awareness hub, quiz and water-saving estimate calculator
- Local-only water issue demonstration form (browser local storage)
- AQUA AI local knowledge chatbot (no API key required)
- Responsive layouts and project documentation

## Data integrity notes

- The PDF repeats a GPS overlay on several fieldwork photographs: **14.520308° N, 79.902565° E**. The site labels it as a fieldwork reference only, not an individual facility pin. The report mentions GPS ground-truth and hand-pump coordinates, but the supplied PDF does not expose a readable facility-by-facility coordinate list.
- Individual coordinates for the water facilities were not found in the report, so facility pins are intentionally not fabricated.
- The report documents the RWSS dispensing arrangement as ₹5 for 20 litres. This is presented as a report observation, not a current price guarantee or quality certification.
- No laboratory water-quality results, live sensor readings or verified operational status were supplied.
- The report says its archive contains 20 original fieldwork photographs. Nine distinct photo assets were directly extractable from this PDF copy (pages 16, 19, 23, 27, 31, 35 and 43); the remaining 11 report-referenced images are not separately present as extractable photo assets in the supplied copy. Other decorative/stock illustrations and logos were excluded.
- Issue reports are stored in this browser only. The admin view is a local demonstration; secure multi-user administration needs a backend and authentication.

## Deployment

Push this folder to a GitHub repository and connect the repository to Netlify or Vercel. Build command: `npm run build`. Publish directory: `dist`.

## Tech stack

React, TypeScript, Vite, Leaflet, React-Leaflet, OpenStreetMap, Recharts, Lucide React and Framer Motion-ready component architecture.
