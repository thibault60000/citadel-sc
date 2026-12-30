# Light theme

**Dark is the base and the default.** Light is a theme the visitor *chooses*; it does not follow the system setting. The
site is an instrument you open next to the game. The light theme is for daytime, bright rooms, or a phone outdoors.

| Part | File |
| --- | --- |
| Light values, dark islands | `app/src/styles/theme-light.css` |
| Shared tokens (dark values) | `app/src/app/[lang]/globals.css` (`:root`) |
| Mechanism | `app/src/lib/theme.ts` |
| Switch, in the footer | `app/src/components/theme-switch.tsx` |

## 1. Palette

| Token | Dark | Light | Light contrast on `--bg` |
| --- | --- | --- | --- |
| `--bg` | `#12110e` | `#eeebe3` | — |
| `--bg-2` | `#0b0a08` | `#e4e0d5` | — |
| `--panel`, `--panel-solid` | `#1c1a16` | `#f7f5f0` | — |
| `--panel-hi` | `#25221d` | `#e4e0d5` | — |
| `--line` / `--line-2` | `rgba(236,230,216, .12 / .24)` | `rgba(20,20,20, .16 / .4)` | — |
| `--ink` | `#ece6d8` | `#141414` | 15.5:1 |
| `--ink-2` | `#b3ac9c` | `#3e3b35` | 9.4:1 |
| `--ink-3` | `#948d7f` | `#5c584f` | 6.0:1 |
| `--cyan` / `--cyan-ink` | `#f2c230` / `#f2c230` | `#e3ad12` / `#7a5800` | 5.5:1 |
| `--amber` / `--amber-ink` | `#ee8d45` / `#ee8d45` | `#c9641b` / `#8d4210` | 6.0:1 |
| `--green` / `--green-ink` | `#74c27a` / `#74c27a` | `#3f8f46` / `#2b6a31` | 5.5:1 |
| `--blue` / `--blue-ink` | `#55b4e0` / `#55b4e0` | `#2a7fb0` / `#1d5f86` | 5.8:1 |
| `--red` / `--red-ink` | `#e5574a` / `#ef7a6f` | `#c63b2f` / `#a52a20` | 6.0:1 |
| `--violet` / `--violet-ink` | `#a890e8` / `#a890e8` | `#7a5bd1` / `#5536a8` | 7.1:1 |
| `--sand` | `#d9b98a` | `#a87f3a` | — |
| `--teal` | `#3fc1b0` | `#1f9384` | — |
| `--pink` | `#ec86b0` | `#c95486` | — |
| `--slate` | `#b4c3da` | `#6a80a3` | — |
| `--lime` | `#c0d65c` | `#83992a` | — |

For the accents, the contrast is that of the `-ink` token, the one used for text. It is higher on `--panel-solid` and
about 10% lower on `--panel-hi`, where the lowest is `--cyan-ink` at 4.9:1. `--on-accent` (`#12110e`) reaches 9.2:1 on the
light theme's yellow.

### Two tokens per accent

In the dark theme, one bright accent works both as a fill (a solid button) and as text (a link, a chip). In the light
theme, accent text has to be *dark* to be readable while the fill stays *bright*. Hence the `--*-ink` tokens (an accent
as text or as a thin line) and `--on-accent` (text on a fill).

### What stays the same

- **Picture backgrounds** (`.card-media`, `.showcase`, ship hero), 3D scenes, the holoviewer and the star maps stay dark:
  they are screens, and the theme goes around them.
- **Category colors** keep their hue, in a darker shade.
- **Shapes**, typography, spacing, grid and motion.

## 2. How it is applied

1. `<html data-theme="light">` turns the light theme on. Without it, the site is dark.
2. The choice is kept in `localStorage` (`lc-theme`) and applied before the first paint by an inline script
   (`THEME_BOOT`), so the page never flashes dark first.
3. `color-scheme` follows the theme: scrollbars, native fields.
4. The phone address bar takes `THEME_COLOR` (`#12110e` dark, `#eeebe3` light). The `viewport` of the layout holds the
   dark value, and the script updates the `<meta name="theme-color">` tag.

## 3. Writing CSS for both themes

### 3.1 Tokens

| Token | Role |
| --- | --- |
| `--cyan-rgb`, `--amber-rgb`, `--violet-rgb`, `--green-rgb`, `--blue-rgb`, `--red-rgb` | the accent as "r, g, b": `rgba(var(--cyan-rgb), .4)` |
| `--wash-rgb` | neutral veil: white on dark, ink on light |
| `--line-rgb`, `--bg-rgb`, `--sunk-rgb` | line, translucent page background, background of a field or thumbnail |
| `--panel-rgb`, `--float-rgb`, `--float-tint-rgb` | panel, floating plate (menu, popover), tinted start of its gradient |
| `--surface-rgb` | the solid panel, for a gradient that fades into its card (**never reset** in an island) |
| `--shadow-rgb`, `--shadow-k` | color and strength of drop shadows (`calc(alpha * var(--shadow-k))`) |
| `--cyan-ink`, `--amber-ink`, `--green-ink`, `--blue-ink`, `--red-ink`, `--violet-ink` | the accent as TEXT |
| `--*-ink-hi` | the accent as text on its own tinted chip (pale on dark) |
| `--hue-keep`, `--hue-base`, `--mix-white` | text made from a hue held in a variable (`color: var(--tone)`): see 3.2 |

### 3.2 Rules

- Never `#fff`, `rgba(255,255,255,…)` or `rgba(0,0,0,…)` for a veil or a shadow: use `var(--wash-rgb)` and
  `var(--shadow-rgb)`.
- A translucent tint: `rgba(var(--cyan-rgb), α)`. Accent text: `color: var(--cyan-ink)`. Text on a fill:
  `color: var(--on-accent)`.
- Text whose color comes from a variable (`--tone`, `--tag`, `--t`…):
  `color: color-mix(in srgb, var(--tone) var(--hue-keep), var(--hue-base))`. Dark keeps the whole hue; light pulls it
  towards the ink until it reads at 4.5:1 or more.
- Text mixing a hue with white: `color-mix(in srgb, var(--tag) 55%, var(--mix-white, #fff))`.
- Pale text written as a hex (`#bbf7d0`): `color: var(--p-bbf7d0, #bbf7d0)`. Add its light value to the `GEN:pale` block
  of `theme-light.css`, and its own value to the islands.
- A **picture, 3D scene or map** background stays dark: add its selector to the list of islands (`GEN:islands` in
  `theme-light.css`). The tokens go back to their dark values there, so the text on top keeps its look.
- A color set inline from TypeScript: `var(--cyan-ink)` for text, not a hex.
- A category color is a variable (`--tone`, `--tag`) plus `color-mix`, not a hex in the rule.

### 3.3 Dark islands

Photos and screens: `.card-media`, `.showcase`, `.mg-showcase`, `.gear-showcase`, `.gear-media`, `.hero-bg`,
`.ship-hero`, `.fs-hero`, `.past-hero`, the maps and 3D scenes (except the cargo hold, which is light), the keyboard of
the key guide (`.kb`) and item thumbnails (`.avatar`, `.past-strip li`). The full list is in `theme-light.css`. The
floating buttons, « Un bug ? » (report a bug) and « Comparer » (compare) follow the light theme.

`app/tests/theme.test.ts` keeps the list consistent: any token the light theme changes must be set back to its dark value
in the islands (`--surface-rgb` aside), and the light theme can only change tokens that `:root` defines.

### 3.4 Checks after a big style change

- [ ] Dark: screenshots before and after are identical (live counters and loading images aside), unless the change is
      meant for the dark theme.
- [ ] Light: home, lists (cards and rows), ship / component / crafting / mineral pages, star map, routes, timers,
      dashboard, cart, comparison, menu, search.
- [ ] Phone at 390 px, in both themes.
- [ ] Contrast: text at 4.5:1 or more (3:1 for large text), islands aside.
- [ ] The badges of a page header share the same height (28 px).

The repository has no tool for this. A Playwright script does the job: screenshots compared pixel by pixel, and a walk
through the text nodes that computes the real background and text colors.

## 4. Watch out for

| Risk | Answer |
| --- | --- |
| Pale text left as a hex | no new hex in `globals.css` or `styles/` |
| Inline colors in TypeScript | search for `#[0-9a-f]{6}` in `src/**/*.tsx`; only scenes and canvases should need them |
| Canvas or SVG with fixed colors (`ship-scene`, `emission-scan`, `star-map`) | keep them dark (they are screens), or read `getComputedStyle` |
| Flash on load | the inline script before the first paint, plus `color-scheme` |
