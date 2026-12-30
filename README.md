# La Citadelle

A companion site for SC in French, English, German, Spanish and Italian: ships, components, gear, trading, mining, the
star map, contracts, events and guides. Live at https://www.citadelsc.com. It is an unofficial fan site (see
`FANKIT.md`).

This repository holds the code of the site (`app/`, Next.js), without a few parts of the live version. The real data is
not here: there is only a tiny set of fake data (`app/mocks/`), just enough to run the site and its tests. Models and
pictures taken from the game are not included either: those places stay empty or show a placeholder.

The desktop app has its own repository, [citadelle-app](https://github.com/thibault60000/citadelle-app) (MIT). The site
draws the same instruments as the app, through the `citadelle-app` npm dependency (see `CONTRIBUTING.md`).

## License

The code is published under **PolyForm Strict 1.0.0** (`LICENSE.md`): you can read it, study it and run it at home for
personal, non-commercial use. You may not redistribute it, change it to make another site or app, or use it to earn
money. The game's names, images and trademarks belong to their owners (see `FANKIT.md`). The data shown on the site is
not covered by this license and is not published.

## Run the site

```bash
cd app
npm ci
npm run dev       # http://localhost:3000, on the fake data of app/mocks
npm run check     # types, lint, formatting, dead code, tests
npm run build
```

Set `CITADELLE_DATA_DIR=<folder>` to read another data folder of the same shape (`app/src/lib/data-dir.ts`).

## Where things are

| Path               | Content                                                                         |
| ------------------ | ------------------------------------------------------------------------------- |
| `app/`             | The Next.js site (`src/app` pages, `src/lib` logic, `src/components` interface) |
| `app/mocks/`       | Fake data (at most 2 items per list, made-up numbers and texts)                 |
| `app/I18N.md`      | Interface translations                                                          |
| `app/ANALYTICS.md` | Analytics                                                                       |
| `design/`          | Visual direction (`HANGAR.md`), design system and light theme                   |
| `ACCOUNTS.md`      | Accounts (Discord sign-in, online backup)                                       |
| `CONTRIBUTING.md`  | Code rules                                                                      |

## Server status

A light in the footer shows the state of the game's servers, and a banner appears at the top of the site during
maintenance or an outage (`/api/status`, cached for 5 minutes).
