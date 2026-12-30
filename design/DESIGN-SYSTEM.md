# La Citadelle: design system

The components, page patterns and conventions of the site. Colors, fonts and shapes are in `HANGAR.md`, the light theme
in `theme-light.md`. The source of truth is the CSS (`app/src/app/[lang]/globals.css` and `app/src/styles/*.css`).

`globals.css` is long, and its last sections restyle some of the classes defined earlier (cards, section heads, hero):
check the end of the file before changing a class.

---

## 0. Golden rules (read before any change)

1. **One color = one token.** No new `#hex` or `rgba()` in a component: use `var(--…)` (`rgba(var(--cyan-rgb), .4)` for a
   translucent tint, `var(--cyan-ink)` for accent text). The full rules for CSS that follows both themes are in
   `theme-light.md` §3.2. Remaining debt: the colors hard-coded in scenes (picture backgrounds, 3D, maps, SVG) and about
   300 lines with a hex in TypeScript.
2. **Yellow (`--cyan`) is for what you touch**, nothing else. The other colors tell a category or a state (`HANGAR.md`
   §1 and §2): amber = money, green = ok, red = illegal or danger, violet = rarity and gear.
3. **Dark first, light checked.** Design a new component on `--bg`, then look at it in both themes
   (`<html data-theme="light">`, switch in the footer). A picture or scene background stays dark: it is an "island"
   (`theme-light.md` §3.3).
4. **Five languages** (fr, en, de, es, it): write the French in the code and display it with `t('…')` (`app/I18N.md`).
   Address the player informally in every language. Numbers and dates go through `num()`, `nb()`, `dateRange()`
   (`app/src/lib/ui.ts`), never `toLocaleString` with a hard-coded language. Internal links use `@/components/link`,
   links to share use `shareUrl()`.
5. **No third-party images hard-coded in pages**: image URLs go through `Pic` and the `/img` registry
   (`app/src/lib/images/registry.ts`). No picture → a silhouette or an icon from the sprite, never a hole.
6. **Accessibility**: visible focus (`:focus-visible`, 3 px yellow, ink in the light theme, already global), targets of
   44 px or more on phones, text at 4.5:1 or more, control edges at 3:1 or more, no information carried by color alone
   (add a glyph or a label). `prefers-reduced-motion` stops every animation (already global).
7. **Phones come first too.** No table makes the page scroll sideways: fall back to cards or `minor` columns.

---

## 1. Sizes and typography

The color tokens are in `HANGAR.md` §2, the tokens for both themes in `theme-light.md` §3.1. A category's color is
`Sector.tone` in `app/src/lib/apps.ts`, exposed as `--tone` in the navigation.

| Token | Value | Use |
| --- | --- | --- |
| `--radius`, `--radius-lg` | `0px` | square corners everywhere |
| `--cut` / `--cut-s` | `clip-path`, 18 px / 10 px | cut top-right corner of pictures, cards and countdowns |
| `--shadow` | `0 14px 34px -14px`, black at 70% | floating surfaces (menus, dialogs) |
| `--wrap` | `1240px` | maximum content width (`.wrap`, 20 px padding) |

| Element | Size |
| --- | --- |
| `h1`–`h4` | display font, 800, capitals, line height .95 |
| `.page-head h1` | `clamp(34px, 4.5vw, 52px)` |
| `.section-head h2` | `clamp(34px, 4vw, 56px)`, 900 |
| `.card-title` | 24 px, 800 |
| body text | 16 px / 1.55; page lead 16.5 px |
| `.card-sub`, help text | 13.5 px |
| `.chip` | 12.5 px / 500 |
| `.eyebrow` | mono, 12 px, capitals, `--ink-2` |
| table header `.dt th` | 11.5 px, `.08em`, capitals |

Do not go below 10.5 px. Numbers compared in a column use `.mono`.

The page background is plain `--bg`. The header is sticky, on a solid `--bg-2` plate.

---

## 2. Components (global classes)

In order of preference: **reuse** an existing class or component, combine some, or create one with the tokens. React
components live in `app/src/components`, with one CSS file per component in `app/src/styles` (imported by the component).

### Buttons

| Class | Look |
| --- | --- |
| `.btn` | yellow fill, `--on-accent` text, 44 px, display font 700, 16 px; hover: `brightness(1.1)` |
| `.btn--ghost` | light veil and `--line-2` border; hover: yellow veil and yellow border |
| `.src-link` | discreet link to an outside site (RSI, Erkul, UEX), 11.5 px at 80% opacity, yellow on hover |

One solid button per area. Secondary actions use `.btn--ghost`. Text links use `MoreLink` (`.link-more`: ink, Barlow 700,
capitals, yellow on hover).

### Chips and badges

| Class | Use |
| --- | --- |
| `.chip` | neutral (`--panel-hi`, `--line` border, 12.5 px) |
| `.chip--cyan` `--amber` `--red` `--green` `--blue` `--violet` | meaning: info / price or warning / illegal / ok / rare / rarity |
| `.chips` | row of chips (flex, gap 6) |
| `PartTier` (`components/part-tier.tsx`) | size `S3` + class (Mili/Civil/Indus/Furtif/Course) + grade A–D, `big` for item pages |
| `.badge-corner(-r)` | chip on a card's picture (top left / right) |

**Badge height**: in the header of an item page (`.side`, `.ship-hero-body`, `.ore-hero`, `.page-head`), chips and
`PartTier big` are all **28 px** high; the `PartTier` of cards is 22 px. A new header badge joins the rule in
`app/src/styles/source-links.css`.

Part class colors: `PART_CLASS` (`app/src/lib/ships/part-class.ts`). Ship careers: `careerStyle` (`app/src/lib/ui.ts`),
told by their pictogram. Rarities: `RARITY_ORE` / `RARITY_GEAR` (same file). **Any new colored category needs a glyph from
the sprite as well as its color.**

### Surfaces and cards

| Class | Look |
| --- | --- |
| `.panel` | solid plate: `--panel`, `--line` border |
| `.card` | `--panel`, no border, cut corner; `a.card:hover`: `--panel-hi` background and yellow title, nothing moves |
| `.card-media` | 16/9 picture with the shared grading, fading to the background at the bottom; holds `Pic` |
| `.card-body` / `.card-title` / `.card-sub` / `.card-foot` | content: eyebrow, title, subtitle, footer with a chevron |
| `.grid` | `auto-fill, minmax(270px, 1fr)`, gap 18 (`.grid--wide`: 340 px) |

### Headers, sections, item pages

| Class | Role |
| --- | --- |
| `.page-head` (`PageHead`) | `eyebrow` + `h1` + paragraph (720 px at most); `.page-head-row` for actions on the right |
| `.section` / `.section-head` (`Section`) | 56 px top margin; h2 title and help on the left, `MoreLink` on the right |
| `.detail` / `.showcase` / `.side` | item page: picture on the left, information (chips, h1, facts) on the right |
| `.facts` / `.fact` | tiles of key figures (one-line label, bold value) |
| `.back` | « ← Retour » (back) link above item pages |
| `Zone` / `Block` / `LayoutBar` (`components/page-layout`) | blocks of an item page that the visitor can move or hide; **the page header stays outside the blocks** |
| `Breadcrumbs` (`components/json-ld`) | breadcrumb + JSON-LD, on every item page |

### Lists (filters + views)

Reference: `app/src/app/[lang]/(site)/ships/page.tsx`.

| Element | Detail |
| --- | --- |
| `.sf` | grid: search + « Filtres » (filters) button; `.sf-search` (46 px, `SearchInput`: searches as you type) |
| `.sf-panel` / `.sf-body` / `.sf-group` / `.sf-title` / `.sf-chips` | foldable panel of chip groups; `FilterLink` = link chip with a count, greyed out if it leads nowhere (`app/src/lib/filters/facets.ts`) |
| `.sf-active` / `.sf-pill` / `.sf-clear` | active filters, removed one by one or all at once |
| `ViewSwitch` | Cards / Rows, plus compact tiles or 3D on some lists; the choice is in `?view=table`, `localStorage` **and the `lc-vue` cookie** (the proxy redirects, so the cards do not flash first). Phones only get cards |
| `.dt` + `DataTable` | rows view: sortable headers, `numeric` columns (aligned right) and `minor` ones (hidden on phones) |
| `.pager` | previous · 2 / 5 · next |

### Other

| Element | Detail |
| --- | --- |
| `.eyebrow`, `.muted`, `.mono`, `.sr-only` | text utilities |
| `Icon` + `icon-sprite.tsx` | SVG glyphs `i-*`, 1.8–2 px stroke, `currentColor`; to add one, add a `<symbol>` **and** its `IconName` entry (`icon.tsx`) |
| `Pic` | picture with an icon as fallback; **always** give `alt` |
| `SourceLinks` | discreet links to outside sources (UTM `lacitadelle`), under the header of an item page |
| Site guide | `GUIDE_VERSION` (`app/src/lib/guide-version.ts`): raise it **only when asked**, it shows the guide again to everyone |
| Theme | `html[data-theme='light']` (light, by choice), dark by default; `ThemeSwitch` in the footer; `app/src/lib/theme.ts` |

---

## 3. Page patterns

- **List**: `PageHead` → `.sf` (search + filters) → `.sf-active` → grid of `*Card` or `DataTable` → `.pager`.
  A list without filters is prerendered (`app/src/lib/static-lists.ts`, pages in `(site)/static/`): add it to
  `STATIC_LISTS`.
- **Item page**: `Breadcrumbs` → `.back` → `.detail` (picture + `.side`: chips, `h1`, English name in `.muted`,
  `SourceLinks`, facts) → `LayoutBar` → `Zone` of `Block` (each `section` with a `.section-head`).
- **Data**: show where a value comes from and how old it is (a label and an age, never a dot alone).
- **Menu**: `SECTORS` in `app/src/lib/apps.ts` (an entry = `href`, `label`, `hint`, `icon`, `subs`).
  `app/tests/apps.test.ts` reports a forgotten page. Also update `app/src/lib/search/index.ts` (search palette) and
  `app/src/lib/sitemap.ts`.

## 4. Motion

Three durations and one ease (end of `globals.css`): a state answers in 120 ms (`--t-state`), something enters in 200 ms
(`--t-enter`), a panel slides in 320 ms (`--t-panel`), all with `--ease`. Moves are short and play once. No background
animation, scan lines or automatic scrolling. `prefers-reduced-motion` stops everything.

## 5. Before handing in a UI change

1. No new hex or `rgba()` (or a token added and documented in `HANGAR.md`).
2. Readable at 390 px wide, with no sideways scrolling of the page.
3. Keyboard: visible focus, logical order, `aria-label` on icon buttons.
4. `npm run check` passes.
5. If the structure of a page changes: update `STATIC_LISTS`, the search, the sitemap and, only when asked,
   `GUIDE_VERSION`.
