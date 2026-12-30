# Code rules

## Language

Code, comments, docs, commits and pull requests are in English. The texts players see are written in French first, the
site's base language, then translated.

## Translations

The site exists in French (base), English, German, Spanish and Italian. Any French text on screen (interface, guides,
metadata) ships with its translation in the other four languages:

1. every displayed text goes through `t()` (`app/I18N.md`); names from the game are never translated;
2. in `app/`, run `npm run i18n:extract`, then `npm run i18n:todo` to list what is missing in `.cache/i18n-todo/`;
3. fill in each file (same keys, `{x}` variables kept, a friendly tone with the informal "you" where the language has
   one), then run `npm run i18n:apply -- <lang> <ui|content> <file>`;
4. `npm run i18n:todo` must show **0 to translate** for all four languages. Commit `src/i18n/messages/*.json` with the
   rest.

Exceptions: the private pages, and the texts `i18n:extract` skips. The instruments shared with the desktop app carry
their own translations in the `citadelle-app` package: fix them there, not in the site's catalogs.

## Release notes

A change players can see adds a short line to `app/src/lib/changelog.ts` (the `/changelog` page, translated like the
rest). Say what the player sees, not how it was done.

## Before pushing

The hooks in `.githooks/` (turned on by `npm install` in `app/`, or by `git config core.hooksPath .githooks`) run
Prettier and ESLint on commit, and `npm run check` on push: types, ESLint, Prettier, dead code (knip) and tests. Do not
bypass them. `npm run format` reformats the code, and knip rejects an export or a file nothing uses.

The desktop app is checked in its own repository, not here.

For a visible change, run `npm run build`, `npm start`, then `npm run qa` (`scripts/qa.ts`). It opens a sample of every
kind of page, on phone and desktop, in the 5 languages, and lists script errors, failed requests, horizontal scrolling,
cut text, broken images and French left in another language (`qa-report.md`).

## Shared instruments

The site takes the instruments of the desktop app from the `citadelle-app` dependency in `app/package.json`, pinned to a
commit of https://github.com/thibault60000/citadelle-app. To update it, change the commit SHA in that URL and run
`npm install` in `app/`.

## Data

The site reads its data through `app/src/lib/data-dir.ts` only. This repository only holds fake data (`app/mocks/`):
never add real data to it.

## Conventions

- Never write the full name of the game or the studio in our own texts: say "SC".
- No donations, ads, subscriptions or sponsorship: the Fankit agreement (`FANKIT.md`) forbids them. Leave the footer
  notices and the logo alone.
- Keep comments short. A comment says **why** (a choice, a unit, a game rule, a format, a browser quirk, a file to keep
  in sync), never **what**.
- Before writing a block, look for the component that already does it: `Section` and `PageHead` (block and page titles),
  `MoreLink` ("… →" link), `staticMeta` (metadata that only depends on the language), `pageLink` (links with filters),
  `localStore` (browser storage). No inline style for what a class already does. CSS variables are written
  `style={{ '--tone': … }}`, with no cast.
- ESLint rejects a file over 500 lines, blank lines and comments aside: split it by topic.
