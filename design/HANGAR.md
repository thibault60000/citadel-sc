# Citadel SC: the Hangar visual direction

The look of the site: colors, type, shapes, navigation. `DESIGN-SYSTEM.md` covers the components and page patterns,
`theme-light.md` the light theme. The token values live in `app/src/app/[lang]/globals.css` (`:root`); if this file and
the CSS disagree, the CSS wins.

Reference mockups: the design canvas, pages « Hangar v2 », « Vraies données »,
« Accueil réel » and « Navigation mobile ».

## 1. The five rules

1. **Yellow is what you touch.** The main button (one per area), links, the selection, keyboard focus, and the logo.
   Never as decoration: no yellow titles or icons.
2. **Color tells the category.** Nine categories (`app/src/lib/apps.ts`), one color each (tokens below). An element takes
   the color of the category it leads to (rail, panel, favorite, group of results, phone menu), **always with
   its icon and name**: nobody remembers nine colors on their own. A ship's career is a neutral label with a pictogram,
   not a color.
3. **A label tells the state.** Warning = yellow outline, danger = red fill, uncertain = dotted (a price to check in game
   is uncertain, not dangerous), live now = yellow fill.
4. **Square corners.** No rounding (`--radius: 0px`). The cut top-right corner (`clip-path: var(--cut)`, taken from the
   logo) is kept for pictures, cards and countdowns.
5. **Hatching = happening now.** The yellow and black stripe (`--hazard`) is only for an event that is running.

No glass (`backdrop-filter`), glow, decorative gradient or starfield. A fade to the background is only allowed to lay
text over a photo.

## 2. Tokens (dark, the default)

| Token | Value | Role |
| --- | --- | --- |
| `--bg` | `#12110E` | page background (a warm black, never blue) |
| `--bg-2` | `#0B0A08` | header, full-width bands |
| `--panel`, `--panel-solid` | `#1C1A16` | plates: cards, blocks, rows |
| `--panel-hi` | `#25221D` | hover, caption, countdown |
| `--line` / `--line-2` | ink at 12% / 24% | line between plates / field border |
| `--ink` / `--ink-2` / `--ink-3` | `#ECE6D8` / `#B3AC9C` / `#948D7F` | text, secondary, details (≥ 4.8:1 on every plate) |
| `--cyan` (historical name) | `#F2C230` | **the signal yellow**: action, link, focus |
| `--green` | `#74C27A` | Missions, ok |
| `--blue` | `#55B4E0` | Ships |
| `--violet` | `#A890E8` | Gear, rarity |
| `--amber` | `#EE8D45` | Trade, prices |
| `--sand` | `#D9B98A` | Map |
| `--teal` | `#3FC1B0` | Mining |
| `--pink` | `#EC86B0` | RSI store (real money) |
| `--slate` | `#B4C3DA` | Guides and news |
| `--lime` | `#C0D65C` | Community |
| `--red` | `#E5574A` | danger, illegal |
| `--on-accent` | `#12110E` | text on a yellow or category fill, **in both themes** (never `var(--bg)`, which turns to paper in the light theme) |

`--cyan` kept its name to avoid rewriting 800 rules, but it is the yellow. A new component uses `var(--cyan)` for what you
touch and the category's token (`--green`, `--blue`, `--sand`…) for a category.

Light theme (`theme-light.css`): paper `#EEEBE3`, ink `#141414`, the same categories in darker shades. The heroes of the
home and event pages sit on the paper; only the photo (`.hero-bg`) stays a dark island. The focus ring turns to ink,
because yellow only reaches 1.7:1 on paper.

## 3. Typography

| Family | Variable | Use |
| --- | --- | --- |
| Big Shoulders Display 700–900 | `--font-display` | titles (capitals), big numbers, buttons |
| Barlow 400–700 | `--font-body` | text |
| JetBrains Mono 400/600 | `--font-mono` | labels (capitals, 11–12 px), aligned numbers, codes |

The files are self-hosted in `app/public/fonts` (SIL OFL 1.1 license, Fontsource packages).

## 4. Key components

- **Main button** (`.btn`): yellow fill, `--on-accent` text, Big Shoulders Display 700, 16 px, 44 px high. Secondary
  (`.btn--ghost`): a light veil and a 1 px `--line-2` border.
- **Ten-notch gauge**: ink notches, empty ones in `--line-2`. It informs and cannot be used, so it is never yellow.
- **Part grade A–D** (`.grade`): told by shape (filled, thick outline, thin outline, dashed), not by color.
- **Hardpoint size**: a square with an ink outline, thicker from S1 to S10.
- **Picture**: the shared grading `var(--grade)` (`sepia(0.35) saturate(0.8) hue-rotate(-10deg) contrast(1.06)
  brightness(0.96)`, warm because the server grading in `app/src/lib/images/grade-pixels.ts` still leans towards the old
  cyan), a cut corner, and the caption joined underneath.
- **Panels** (pages panel, phone menu, search): one solid plate, no cut corner, no yellow edge.

**Exception: weapon and component families.** On the ship page (`app/src/styles/hardpoint.css`), each family keeps a hue
of its own (`--fam-*`, with the light values in the same file), only on the card's stripe and on the icon of its title
and chip. Never red (danger) or yellow (what you touch), and never the same hue for two families. Flight and "other" stay
in ink. The icons keep at least 3:1 on the plates, in dark and light.

## 5. Navigation

- **Desktop**: a 104 px rail (« À moi », the nine categories, then App, « Aide », « Compte », « Bug, avis ») and a 264 px panel with the
  pages of the chosen category, their sub-pages and a filter over all pages. The panel is docked from 1440 px wide and
  can be folded (button or M key, the choice is remembered). Picking a page folds it, the rail reopens it. Below 1440 px
  it opens over the page. Between 1600 and 1880 px, the extended page width waits until the panel is folded
  (`app/src/lib/wide.ts`). The header holds the search (Ctrl K), which takes the room, the daily games
  under one button, then « Nouveautés » (what's new), the language and GitHub at the right end.
- **« À moi »** (my things): dashboard, fleet, cart, Wikelo inventory, blueprints, favorites (in the order you choose),
  recent pages.
- **Phone** (up to 860 px): a bottom bar with **« Accueil » · « Menu » · « Chercher » · « À moi »** (home, menu, search, my
  things), yellow on what is open. « Menu » shows the nine categories and, below, the pages of the one you touch. At the
  top of a page: its category, then its neighbors as tabs.
- Add a new page to `app/src/lib/apps.ts`, in a group or under a page (`subs`). Otherwise the menu does not know it.
