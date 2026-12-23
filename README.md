# አይ ቡና · Ay Buna

An interactive Ethiopian coffee ceremony and single-origin cup studio. Built for the craft of it — tactile roasting, live clay *jebena* pours, procedural Web Audio foley, and an heirloom coffee journal.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## What's inside

- **Roasting Entrance (`/`)**: Scroll-driven *menkeshkesh* roasting ceremony — 156 beans transition from highland green to glossy dark roast, with interactive pointer stirring, live roast temperature readout, first-crack sparks & chaff, frankincense (*etan*), clickable ceremony chapter rail, procedural audio foley, and a liquid **አይ ቡና** pour reveal.
- **Craft Your Cup Studio (`/craft`)**: Split-studio configurator paired with a parallax-responsive canvas ceremony stage (*rekebot*, *tibeb* runner, *chefe* grass, *Adey Abeba* flowers, incense, and animated pour):
  - Single-origin selection (**Yirgacheffe**, **Sidamo**, **Harar**) with tasting notes, altitude, process, and live flavor balance profile.
  - Drink-specific ceremony touches (`Salt`, `ጤና አዳም` / rue herb for Jebena Buna; size, shots, milk, and latte art for espresso drinks; crystal ice & condensation for Iced Buna).
  - Perforated ritual receipt with server-validated pricing (`POST /api/orders`).
  - Live charcoal-brazier **Brew Tracker** with copyable order code, ready chime, and skip-to-ready demo mode.
  - **Coffee Journal** passport with animated **አቦል · ቶና · በረካ** ink stamps and one-tap **Pour again** replay.

## Architecture

- `lib/menu.ts` — Shared typed menu, origins, flavor balance math, and server/client validation.
- `lib/canvas.ts` — Shared procedural art renderers (jebena, chefe, incense, woven mesob ring, tibeb border).
- `lib/audio.ts` — Zero-dependency Web Audio foley synthesizer (sizzle, crackle pops, pour, ceramic clink, stamp, chime).
- `components/` — Typed React components (`Entrance`, `CupExperience`, `CupScene`, `BrewTracker`, `CoffeeJournal`).
- `app/api/orders/route.ts` — Server-side validated & priced order API.

## Database (optional)

Run `schema.sql` in Postgres and set `DATABASE_URL` in `.env.local` (see `.env.example`). Without it, orders return a demo confirmation ID without persistence.
