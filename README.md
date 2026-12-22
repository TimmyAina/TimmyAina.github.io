# Timmy Aina — Portfolio

A dark, red-and-cyan personal portfolio inspired by the "agentic build" portfolio reel
(giant outlined `PORTFOLIO` hero, monogram card, monitor feed, numbered sections, floating
status dock, custom cursor and particle intro).

Live preview: open `index.html` in a browser — no build step, no dependencies.

## Structure

```
portfolio/
├─ index.html              ← all content lives here
├─ css/style.css           ← design tokens + layout (edit :root for colors)
├─ js/main.js              ← preloader, cursor, tabs, reveals, clock, nav
├─ assets/
│  ├─ favicon.svg
│  ├─ img/portrait.jpg     ← hero portrait (red-duotone treatment, 720×941)
│  └─ fonts/               ← self-hosted webfonts (Anton, Instrument Serif, Inter, JetBrains Mono)
├─ tools/                  ← optional dev helpers (headless Chrome screenshot + measure scripts)
└─ README.md
```

## Run locally

```bash
cd portfolio
python -m http.server 8080
# open http://localhost:8080
```

(Any static server works. Fonts are local, so the site works offline.)

## Editing content

| What | Where |
|---|---|
| Name, role, bio, metrics | `index.html` → `<section class="hero">` |
| Monitor items (top-right feed) | `index.html` → `<aside class="monitor">` |
| About paragraphs + principles | `index.html` → `<section id="about">` |
| Flagship card + architecture tabs | `index.html` → `<section id="flagships">` |
| Project cards | `index.html` → `.deploy-grid` / `.matrix-grid` |
| Contact links | `index.html` → `<section id="contact">` |
| Colors / fonts / spacing | `css/style.css` → `:root` tokens |

### Contact links in use

- Email — `timmyaina754@gmail.com`
- WhatsApp — `https://wa.me/2348039245357`
- Phone — `+234 803 924 5357`
- GitHub — `https://github.com/TimmyAina`

## Notes

- All animations respect `prefers-reduced-motion`.
- The preloader has a Skip button and a safety timeout.
- The `PORTFOLIO` display heading auto-fits the viewport width (JS measure + ResizeObserver).
- The hero portrait (`assets/img/portrait.jpg`) was made from
  `Downloads/Professional Student Portrait.png`: centre-cropped to the card ratio, headroom
  added by mirroring the studio backdrop, then red-duotone graded (shadows → deep maroon,
  midtones → crimson, highlights → soft rose) with a soft vignette.
  To swap the photo, replace that file (recommended 720×941, 3:3.92) — the CSS `object-fit: cover`
  handles the rest (`object-position: center top`).
- `.pc-photo` CSS controls the portrait; `.portrait-card::after` adds the bottom gradient +
  stripe texture that keeps the status pill readable.
