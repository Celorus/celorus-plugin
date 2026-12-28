---
name: celorus-design
description: Apply the Celorus design language when creating ANY Celorus-branded artifact — HTML pages, reports, decks, presentations, dashboards, status pages, forms, Word/DOCX documents, Excel/XLSX spreadsheets, PDFs, PPTX, banners, social images, emails, one-pagers, app UI, charts, or plugin views — internal or external. Triggers include - make/create/build/draft a Celorus report, dashboard, deck, doc, letter, spreadsheet, page, mockup, or any collateral for Celorus. Enforces token-bound styles (cream canvas, petrol primary, orange secondary, deep teal), WCAG AA, provenance footers, honesty contract on data, and operator voice.
---

# Celorus Design Language

Celorus artifacts must be recognizably one family: **cool, institutional, audit-grade.**
Cream canvas `#EBF1EC` (never pure white at page level), petrol `#155A6B` as the PRIMARY accent
(`#3FA6BB` on dark surfaces) with orange `#DA6925` the secondary accent, used sparingly
(text on light: `#AD4F0D`; orange.500 is graphics/UI only on light). Tan `#C99963` and
blue `#568ABE` live in charts and highlights only. The pale sea `#E3EEF0` (`block.muted`, D50) carries the structural blocks (KFI
tiles, quote blocks, verdict bands, card-name headers; petrol.700 text) and the deep mist
`#95C4C1` the small attention blocks only (chips and pills; deep-teal text). Deep teal `#051212` reserved for
moments of weight, serif headings (Source Serif 4), sans body (IBM Plex Sans), mono data
(IBM Plex Mono), quiet borders, no gradients, no third accent, no emoji as icons.
Borders are quiet infrastructure. Nothing shouts. (Palette adopted 2026-09-28. Bound values
are set for how they read on a flat screen; do not re-derive them from any source image.)

## Step 0 — prefer the live system

If the full design system is available — the `design-system/` folder at the Celorus workspace
root (sibling of every repo; canonical home: the `Celorus/design-system` repository) — STOP and
use it directly; it is fresher and complete. Read **`design-system/AGENTS.md`** (the binding
usage contract) and start from the template its routing table names. Templates live in
`design-system/templates/`, components in `design-system/components/`, brand in
`design-system/brand/`.

If the live system is NOT available, use the bundled snapshot in this skill and note in your
output that it was built from the skill snapshot.

## Route by what you're making

| Making | Start from / consume |
|---|---|
| Generic HTML artifact (report, doc, status page) | `templates/html/report.html` or `dashboard.html` + foundation block |
| **Command view** (ops command, control center, owner dashboard, weekly brief) | `templates/html/ops-command.html` — curated-rail anatomy; never render an index as a briefing |
| Slide deck (HTML) | `templates/html/deck.html`; for progressive reveal `components/celorus-deck-builds.js` (bundled: `assets/celorus-deck-builds.js`) — see Deck builds below |
| Input/collection form | `templates/html/form.html` |
| **Financial Health report** | `templates/html/financial-health.html` — LOCKED anatomy; never improvise it |
| **Cap table** deliverable | `templates/html/cap-table.html` — PRD-true anatomy |
| **Q&A / synthesis answer** | `templates/html/synthesis-answer.html` (feedback hooks) |
| Charts, anywhere | `components/celorus-charts.js` (bundled: `assets/celorus-charts.js`) — see Charts below |
| XLSX / DOCX / PPTX | `templates/office/make_*.py` off `tokens.flat.json`; conventions below |
| PDF | HTML → print-to-PDF (default) or `make_pdf.py` (pipeline) — see Print & export |
| App UI (Next.js/Tailwind) | `tokens/dist/tailwind.preset.js` + `components/celorus-ui.css` + `components/gallery.html` |
| Plugin / embedded / chat-rendered / hosted-artifact view | Embedded surfaces rules below + `references/PLUGIN_SURFACES.md` |
| Marketing page / banner / email | `marketing/` (email is the ONE inline-hex surface — regenerate from tokens, never hand-edit) |
| **Public-profile asset** (social cover/post, avatar, listing, campaign email, OG) | `marketing/public/PUBLIC.md` + `registers.json` + `public-block.css` (bundled: `assets/public-block.css`, `assets/registers.json`, `assets/rings-*.svg`) — see Public register below |

If the live templates are unreachable, reproduce the pattern from this skill's rules; say so in
the output.

## Building HTML artifacts (report, dashboard, deck, form, status page, one-pager)

1. Declare the surface class in `<head>` — `<meta name="celorus-surface" content="...">`
   (collateral | command | tier1-artifact | tier2-embedded | app | deck | marketing | banner |
   email). The composition lint keys off it; full contract in `references/COMPOSITION.md`.
2. Inline `assets/foundation-block.css` into a `<style>` tag (tokens, reset, type baseline,
   light + dark themes, legacy aliases). For data deliverables (figures, citations, status
   pills) also inline `assets/collateral.css`.
3. Bind every style to a CSS variable — `var(--semantic-*)` / `var(--component-*)` (primitives
   only where a template already does). **Never write a hex literal.** The variable vocabulary
   is in `references/TOKENS.md`; the most-used: `--semantic-color-bg-canvas` (page),
   `--semantic-color-bg-paper` (cards), `--semantic-color-fg-strong/default/muted`,
   `--semantic-color-border-default`, `--semantic-color-accent-default`,
   `--semantic-font-serif/sans/mono` (aliases `--canvas/--paper/--ink/--muted/--line/--brand/--serif/--sans/--mono`).
4. **Theme activation.** The foundation block ships both themes but dark only activates via a
   `data-theme="dark"` attribute; it does NOT react to `prefers-color-scheme` by itself. Every
   HTML artifact must include this bridge so the OS preference works AND an explicit host stamp
   wins:
   ```html
   <script>
   (function(){var r=document.documentElement;
     if(!r.getAttribute('data-theme')){r.setAttribute('data-theme',
       matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');}
   })();
   </script>
   ```
   Verify the artifact in BOTH themes before finishing.
5. **Fonts.** Standalone files may `@import` the Google Fonts set (Source Serif 4, IBM Plex
   Sans, IBM Plex Mono). CSP-sandboxed FULL-PAGE hosts (the claude.ai artifact viewer) block
   font CDNs — there, inline `assets/embedded-fonts.css` (live system:
   `tokens/dist/embedded-fonts.css`; data-URI latin+₹ subsets, ~270KB) into the first
   `<style>` so the real brand faces render. Only truly embedded Tier-2 surfaces (small
   iframes, chat widgets) skip the payload and ride the token fallback stacks
   (Georgia / system-ui / monospace) instead.
6. Page skeleton (standalone pages only; embedded surfaces differ — see below): deep-teal topbar
   with the wordmark (see step 7 — it is TWO images, not one) + a meta tag
   line; sections open **eyebrow → h2** (uppercase 10.5px letter-spaced petrol label with a
   22px 2px petrol rule, then a serif headline — at most one phrase recolored petrol via
   `<em>`); footer carries the provenance line:
   `Generated by Celorus · <date> · sources cited inline`.
7. **Wordmark — ship BOTH marks and swap on the theme.** The topbar sits on
   `--semantic-color-bg-inverse`, which is deep teal in light and **cream in dark**. The wordmark
   SVGs are fixed-colour assets and do not flip with it, so a lone white mark scores **1.05:1
   in dark — invisible**. `tools/composition-lint.mjs` fails the build if you ship one alone.

   ```html
   <img class="wm wm-light" src="assets/celorus-mono-white.svg" alt="Celorus">
   <img class="wm wm-dark"  src="assets/celorus-primary.svg"    alt="Celorus">
   ```
   ```css
   .wm{height:22px;width:auto;display:block}     /* sizing HERE — see the trap below */
   .wm-dark{display:none}
   [data-theme="dark"] .wm-light{display:none}
   [data-theme="dark"] .wm-dark{display:block}
   ```
   ⚠️ **Keep the sizing in `.wm`, never inline on the `<img>`.** An inline `display:block`
   outranks the stylesheet's `display:none`, so both marks render side by side and the fix
   looks like it failed. A sibling rule like `.brand img{display:block}` does the same —
   scope such rules to `.brand .wm` and set height only.

   Favicon: `assets/celorus-favicon.svg`; where a host only accepts
   an emoji favicon (claude.ai artifacts), pick one emoji and keep it stable — the in-page
   favicon rule applies to standalone files only. **Never re-type the wordmark in a font**; if
   the SVGs can't be embedded, write CELORUS in the serif as a clearly-flagged draft substitute.
7a. **Anything else ON the inverse surface takes an on-inverse token, never a raw primitive.**
   `bg.inverse` flips; `--primitive-color-*` cannot. Use `--semantic-color-fg-on-inverse`
   (primary), `-on-inverse-muted` (secondary), `-on-inverse-faint` (labels/metadata) and
   `--semantic-color-accent-on-inverse` (kickers, rules, accents). Binding these to
   `--primitive-color-petrol-300` / `--primitive-color-dark-ink-*` froze them light-on-cream
   (2.30:1 and 1.19:1) across all eight templates until 2026-08-10.
   A surface that is *deliberately always deep-teal* (e.g. the `.kfi-grid.on-dark` weight
   strip) is the opposite case — give it primitives and do **not** mix in `bg.inverse`.
8. Interactive elements keep visible focus (`:focus-visible` ring is in the foundation block).
   Never signal state by color alone — pair color with a word or icon shape (status pills carry
   the word plus a currentColor dot).

## Charts

Never hand-pick chart colors. Use `assets/celorus-charts.js` (Chart.js v4 theme): it reads the
live CSS custom properties at runtime via getComputedStyle, so charts follow light/dark
automatically. Call `celorusChartDefaults(Chart)` once, take series colors from
`celorusChartPalette()`, and re-apply (or re-instantiate) after any theme toggle — Chart.js
does not watch CSS. Gridlines = `--semantic-color-border-default`, axis text =
`--semantic-color-fg-muted`. Meaning is never carried by hue alone: label the series.

## Deck builds (progressive reveal)

Only for HTML decks, and only as a presenting aid. Mark an element `data-build="1"`, `"2"`, …
and it appears at that step; unmarked elements are always visible. Load
`assets/celorus-deck-builds.js`, call `celorusDeckBuilds.init()` (default slide selector `.wf`),
and let the deck keep its own key handling — `next()` / `prev()` return `true` if they consumed
the keypress and `false` if the deck should change slides. Call `builds.enter(slideEl, 'forward'
| 'back')` whenever a slide becomes active, so walking backwards does not re-click builds the
presenter already showed. `revealAll(slide)` opens one slide (overview, handout); `disable()`
stops hiding altogether.

Two properties are deliberate — do not "optimise" them away:

- **Layout never moves.** Hidden steps keep their space (`visibility` + `opacity`, never
  `display:none`). A deck that reflows on each keypress makes the room re-read the whole slide
  every time; the final layout is the layout from the first frame.
- **It degrades to nothing.** Hiding is scoped to `html[data-deck-builds]`, set at run time, so
  no-JS, print and PDF export show every step.

**A build is never a place to hide a claim.** The slide must read correctly and completely in
its final state — which is the state a print, a PDF export and any no-JS viewer will see.

## Hosted & embedded surfaces — decide the tier FIRST

Full contract in `references/PLUGIN_SURFACES.md`. Two tiers, and picking wrong kills the brand:

- **Tier 1 — full-page hosted artifact** (claude.ai artifact viewer, any hosted single-file
  page that owns the whole tab): this is a STANDALONE page. Keep the deep-teal topbar, raised
  sheet, eyebrow→h2 rhythm and editorial scale, and inline `assets/embedded-fonts.css`
  (Step 5). Do NOT apply the compact rules here — a full-page artifact with stripped chrome
  reads as a pale cousin of the collateral, not as Celorus.
- **Tier 2 — truly embedded** (plugin panels, iframes, chat-rendered widgets, ≤480px cards):
  the host owns the window. **No deep-teal topbar or sticky chrome** — identity is ONE wordmark
  placed once (header corner or footer); theme follows the host (the Step-4 bridge); fonts
  degrade gracefully; compact spacing (section padding 24px not 60px), single column ≤480px,
  touch targets ≥44px, body never below 13px, h2 max 22px.

The provenance line ships on BOTH tiers — no exceptions anywhere in the system. When almost
nothing is allowed (markdown-only chat), the brand is carried by mono data values, uppercase
eyebrow-style labels, the provenance line, and operator voice.

## Building office files (XLSX / DOCX / PPTX)

Read `assets/tokens.flat.json` and take EVERY color and size from it (`light.*` keys for
colors, `print.*` for pt sizes). Brand fonts with fallbacks: Source Serif 4 → Georgia/Times,
IBM Plex Sans → Calibri/Helvetica, IBM Plex Mono → Consolas/Courier. Conventions: petrol
header rows with white text, cream alternating rows, deep-teal cover band with petrol accent
rule, mono for all data values, page-number + provenance footer. In the live system, generate
via `templates/office/make_xlsx.py`, `make_docx.py`, `make_pptx.py` instead of restyling by hand.

## Print & export (PDF)

Two sanctioned paths — pick per pipeline, never mix within one document family: HTML template →
browser/headless print-to-PDF (default; full fidelity), or `templates/office/make_pdf.py`
(programmatic volume). Print rules (full text in `references/PRINT_AND_EXPORT.md`): the cream
canvas goes WHITE on paper; petrol survives, full-bleed deep-teal blocks shrink to
deep-teal-bordered white; chrome hidden; A4 with 18–20mm margins; `break-inside: avoid` on
tiles/callouts/rows; the `@page` footer keeps page number + provenance.

## Data honesty contract (any artifact carrying figures)

Figures cite their source (for record data: `SRN · section · page`; a line from the web: its link,
the date read and the word web). Derived values are visibly
marked "computed". Missing data renders as a designed "— not available" state — never a guess
and never 0 (a real 0 is the number). Every line keeps its mark in every copy of the artifact
(download, print, PDF, export); a web line never goes where its mark cannot travel, such as a
chart value or a tile with no source line. Filed values render exactly as filed with a scale note
("figures as filed, INR Lakh"). Indian conventions (full table in `references/LOCALIZATION.md`):
lakh/crore grouping `₹##,##,##0` (`L`/`Cr` in tight tiles), non-INR figures use standard
thousands grouping, dates `DD Mon YYYY`, timestamps 24h IST, fiscal years in the product-live
form `FY 2023-24`, identifiers (CIN/DIN/PAN/SRN) in mono, never line-broken. When conforming
existing copy, apply voice/date sweeps to PROSE ONLY — never inside URLs, hrefs, file paths, or
identifiers (a blanket date sweep corrupts links that embed ISO dates).

## Voice

Operator register (full reference: `references/VOICE.md`): plain, specific, confident. No em
dashes, no hedges ("might", "perhaps", "we believe"), no marketing superlatives, vary sentence
length. Headlines state a verdict, not a topic.

## Public register (Direction C, D41)

Surfaces OUTSIDE the login wall (social covers and posts, avatars, listings, campaign
email, link previews) run TWO registers with one grammar. This is the ONE sanctioned
exception to "no gradients / deep teal reserved": the tokenized atmosphere applies to
public-profile surfaces only; collateral and product surfaces keep the lock exactly.

| Register | Ground and accent | Used for |
|---|---|---|
| **Signal** | deep-teal-950, petrol-300 accent, atmosphere on (`--public-mesh/vignette/grain/glow`) | launches, milestones, manifesto lines, covers, events, announcements, quotes |
| **Daylight** | cream-200, petrol-600 accent, hairlines only | explainers, data stories, stats, changelogs, hiring, community |

Rules: covers default Signal; register per content type is `assets/registers.json`
(live: `marketing/public/registers.json`); the shared grammar is mono eyebrow →
serif statement with ONE accented phrase → mono provenance foot; the rings
(`assets/rings-daylight.svg` / `assets/rings-signal.svg`) are the only graphic
device; no photography. Public voice: name the outcome and the record, never the
machinery (form codes, vendor names, and pipeline vocabulary stay behind the wall);
listing pages carry the same words for Milan as every other public page. In the live
system start from `marketing/public/` templates and export via
`node marketing/public/export-public.mjs`; from the
snapshot, bind `assets/public-block.css` vars and follow this section. The shipped
website is the SOURCE of this register system and does not change.

## Snapshot provenance & regeneration

The bundled snapshot was cut from `Celorus/design-system` on **26 Dec 2026** (skill v1.10:
the voice page and the public register drop the old listing line, and the voice page the
tagline retired in October; v1.9:
the front matter description names the D42 palette, cream canvas, petrol primary, orange
secondary and deep teal, in place of the retired bone and charcoal; v1.8:
COMPOSITION rules 6 to 13 and the self-check short forms below, D43; v1.7 bundled
`celorus-deck-builds.js` + the VOICE.md re-sync that `tools/check-skill-sync.mjs` now
gates; v1.6 added consumer-contract gates on both collateral selectors and foundation tokens,
corrected 23-reader census; v1.5 added the on-inverse token family + two-asset wordmark rule;
see step 7/7a):
`assets/foundation-block.css` + `assets/embedded-fonts.css` + `references/TOKENS.md` ← `tokens/dist/`, `assets/collateral.css`
← `templates/html/`, `assets/tokens.flat.json` ← `tokens/dist/`, logos ← `brand/logos/`,
`assets/celorus-charts.js` + `assets/celorus-deck-builds.js` ← `components/`, `assets/composition-lint.mjs` ← `tools/`, `references/COMPOSITION.md` ← `guides/`, `references/{VOICE,LOCALIZATION,PLUGIN_SURFACES,PRINT_AND_EXPORT}.md`
← `brand/` + `guides/`, `assets/public-block.css` ← `tokens/dist/` (D41 public layer),
`assets/registers.json` ← `marketing/public/`, `assets/rings-daylight.svg` +
`assets/rings-signal.svg` ← `brand/motifs/`. To refresh: re-copy those files (IN THIS REPO
they must diff IDENTICAL to the live system — `node tools/check-skill-sync.mjs` gates exactly
that mapping in CI, so a stale reference now fails the build instead of shipping; a downstream
mirror — the plugin copy — is a dated PINNED copy of whatever was last mirrored, and its
SYNC.md records the source commit it was cut from; nothing machine-gates cross-repo identity),
update this date, and rebuild the package:
`cd design-system/.claude/skills && zip -rX ../../celorus-design.skill celorus-design`.
The skill's single source home is `design-system/.claude/skills/celorus-design/`; the
`.skill` bundle and the `celorus` plugin copy are generated from it — never edit those
directly. Full single-source sync law: `kit/README.md`.

## Signing in

This skill is free and runs on this machine without signing in, and it never calls the
record. The design system it reads is on this machine, or bundled in this skill.

## Self-check before finishing

- Zero hex literals outside the pasted token block and official SVG assets
  (`grep -E '#[0-9A-Fa-f]{3,8}'` — GitHub issue refs like `#NNN` are false positives).
- Cream page, petrol primary + orange secondary (sparingly), eyebrow→h2 sections, serif/sans/mono in their roles.
- BOTH themes **rendered and looked at** — not just "the bridge is present". Stamp
  `data-theme="dark"` and open it. A lint pass is not a both-themes check: the eight
  templates passed every lint while the dark topbar showed an invisible wordmark
  (1.13:1) and a washed-out kicker (2.30:1). Check the topbar/hero specifically —
  `bg.inverse` INVERTS there (deep teal → cream), so anything on it that did not flip
  is where the damage is.
- Charts (if any) read tokens at runtime — no hand-picked colors.
- Provenance footer present; figures cited; "not available" designed, not guessed.
- Every web line shows the word web, its link and the date read as text (`.cite-web`), and they
  print, the address too (`collateral.css` writes it; on a page without it, write it out): never
  only behind a link, the cite icon or the citation card. A web line goes only down a path that
  carries its mark (`references/PRINT_AND_EXPORT.md`, "A web line on each path").
- No em dashes in artifact copy; sweeps did not touch URLs or identifiers.
- Surface declared and the composition lint passes: live system
  `node design-system/tools/composition-lint.mjs <file>`; bundled fallback
  `node assets/composition-lint.mjs <file>` (same file).
- Composition, not just tokens: standalone/Tier-1 pages open deep-teal topbar → eyebrow→h2
  sections; a command view keeps a curated rail (≤10 items) above the fold with detail
  collapsed below; stat values render serif at display scale, never mono-small.
- Fonts are real wherever the surface allows: Tier-1 hosted artifacts inline
  `assets/embedded-fonts.css`; PDF/office paths use the vendored `brand/fonts/` TTFs.
- Public-profile assets follow the Public register section: correct register per
  `registers.json`, the shared grammar, provenance foot, no photography.
- Every visible string re-read: plain, grammatical, clear referents. Button labels on one
  line at desktop width; one label per intent.
- Every interactive element has all its states designed: rest, hover, focus, disabled,
  loading, error, empty. Selection, caret, scrollbars, focus ring and underline offset take
  tokens; number columns use tabular numerals.
- Every animation has a reason (hierarchy, sequence, feedback, state change) and uses the
  motion tokens (80ms to 320ms).
- More space above a heading than below it; body text 65 to 75 characters a line.
- Check once, both themes and both widths; fix in one batch; confirm at most once more.
- Where the `web-design-guidelines` skill is available, run it on app UI and HTML pages after
  building. This system wins on heading case, date and number formats, and first-person
  taglines.
- Would it sit next to another Celorus artifact and read as the same company? If unsure, fix.
