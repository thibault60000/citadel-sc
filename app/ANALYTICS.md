# Analytics (PostHog)

The site sends its statistics to PostHog (EU cloud), with no cookie and no profile, so it needs no consent banner. The code is in `src/lib/analytics/` and `src/components/analytics.tsx`.

## Setup

1. Create a project on **https://eu.posthog.com** (**EU** region).
2. In **Project settings → Web analytics**, turn on **Cookieless server hash mode**. Without it, PostHog ignores the site's events.
3. Set this variable when building the site (a build argument of `Dockerfile`):

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_POSTHOG_KEY` | the project's *Project API key* (`phc_…`, **Project settings → General**). The name used in PostHog's docs, `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, works too |

4. Redeploy: the key is part of the build.

Without this variable, the site uses the key of its own PostHog project, written in `src/lib/analytics/client.ts` (a project key is public by design). Nothing is sent from a local copy (localhost) or by robots.

## Check in production

1. Open the site in a normal browser (a private window is fine) and visit a few pages.
2. In PostHog, open **Activity** (or **Live events**): the `$pageview` events arrive about 3 seconds after each page, with `page_type` and `app`.
3. If nothing arrives:
   - check that the key is in the build: the Network tab of the developer tools should show requests to `/ingest/e/`;
   - check that **Cookieless server hash mode** is on in the PostHog project;
   - an ad blocker can block `/ingest` in your own browser.

## Dashboard

`scripts/posthog-dashboard.ts` creates the dashboard « La Citadelle — tableau de bord » with 57 charts (`scripts/lib/posthog-tiles.ts`): audience, returning players, Discord sign-ins, what players create (fleets, Wikelo, CCU…), legal pages, time spent, fleets, routes, events, Citadle (players, games, guesses needed, games given up, streaks, shares, leaderboard) and tools. You can run it again: charts already there (same name) are left as they are.

Set these variables on your own machine only, **never on the server or in git**:

| Variable | Value |
|---|---|
| `POSTHOG_PERSONAL_API_KEY` | a *Personal API key* (`phx_…`, **Account settings → Personal API keys**) with the `insight:write` and `dashboard:write` scopes |
| `POSTHOG_PROJECT_ID` | the project's numeric ID (visible in the URL: `/project/12345`) |

```bash
cd app
POSTHOG_PERSONAL_API_KEY=phx_… POSTHOG_PROJECT_ID=12345 npm run posthog:dashboard
```

`npm run posthog:dashboard -- --dry` prints the queries without sending anything.

PostHog also has its own **Web analytics** dashboard (pages, sources, devices), which fills up by itself.

## What is measured

Every event carries `screen` (`mobile` or `ordinateur`), `installed` (site installed as an app), `language` (site language), `visit_days_7d` (number of different days this browser came in the last 7 days) and `returning` (at least 2 days out of 7). Every page view also carries `page_type` (`/ships/:fiche` for all ship pages), `app`, `sector`, `filters` (the names of the filters in the address) and `from_page`.

| Event | Meaning |
|---|---|
| `$pageview` | A page view (page_type, app, sector, filters, from_page: the previous page, `direct` or `externe` on arrival) |
| `$pageleave` | A page left: $prev_pageview_duration = seconds spent on it |
| `event_guide_viewed` | An event's guide opened (event_key, event_name, live, days_left) |
| `past_event_viewed` | A past event's page opened (event_key) |
| `fleet_created` | First ship added to an empty fleet: one more fleet |
| `fleet_ship_added` | Ship added to « Ma flotte » (my fleet) (ship, fleet_size, origin) |
| `fleet_ship_removed` | Ship removed from « Ma flotte » (ship, fleet_size) |
| `fleet_imported` | Fleet shared by link added (count, fleet_size) |
| `armada_export` | Armada image or link exported (how: download, copy, share, link, x, reddit or bluesky; format, view, ships, hd) |
| `armada_paint` | Official paint picked for a ship in the Armada (ship, paint) |
| `armada_frame` | Frame drawn around selected ships in the Armada (shape: rect or round) |
| `ccu_chain_added` | CCU chain created in « Ma flotte » (start, target, steps, origin: manual or proposal) |
| `ccu_step_added` | Step added to a CCU chain (ship, warbond, origin: manual, proposal, or insert between two ships) |
| `ccu_chain_removed` | CCU chain deleted |
| `ccu_upgrade_added` | Upgrade noted in « Mes upgrades » (my upgrades) (from, to, warbond, applied, paid: the price is filled in) |
| `wikelo_started` | First contract or first item in « Mon suivi Wikelo » (my Wikelo progress): one more tracker |
| `wikelo_tracked` | Wikelo contract tracked (contract) |
| `discord_signin_started` | Click on « Se connecter avec Discord » (sign in with Discord) (from: the page's page_type, or account) |
| `discord_signin_completed` | Back from Discord, account open in this browser (from: page_type of the starting page, or account) |
| `route_to_cart` | « Faire cette route » (run this route): a trade route put in the cart (commodity, from, to, scu) |
| `cart_item_added` | Item added to the cart (kind, item, cart_size) |
| `cart_item_removed` | Item removed from the cart (kind, item, cart_size) |
| `cart_cleared` | Cart emptied (cart_size) |
| `search_opened` | Search palette opened |
| `search_result_clicked` | Search result picked (href, section) |
| `compare_item_added` | Item added to the comparison (family, item, count) |
| `ship_3d_opened` | A ship's 3D view or plan opened (ship, mode) |
| `ship_paint_tried` | Paint tried in a ship's 3D view (ship, paint: its slug, `origine` for the factory livery) |
| `upgrade_dialog_opened` | A slot's « Améliorer » (upgrade) window opened (ship, slot) |
| `price_chart_opened` | Price history opened (kind: commodite, terminal or objet; item: the series) |
| `build_shared` | Ship build shared by link (ship) |
| `part_swapped` | Part changed on a ship's page, from the « Changer » (change) window (ship, slot, part: its slug or stock) |
| `slot_split` | Slot split on a ship's page, one part per mount (ship, slot: its index in the build) |
| `turret_mounted` | Turret added (or removed) where a ship has none by default (ship, bay: the slot, turret: its uuid or stock) |
| `build_preset_applied` | Recommended build applied on a ship's page (ship, preset: combat, combat:energy…) |
| `mining_setup_saved` | Mining setup saved in the calculator (ships) |
| `refine_order_added` | Refining order noted (method, station, ores, scu) |
| `crew_split_copied` | Earnings split copied (members, kind: discord or link) |
| `citadle_started` | Citadle: first guess of a game, one more game (mode: daily or free; number: the day's number) |
| `citadle_guess` | Citadle: a guess (mode; try: its rank; hits: correct cells out of 8; ship: the ship guessed) |
| `citadle_won` | Citadle: ship found (mode; tries; number; streak: days found in a row) |
| `citadle_gave_up` | Citadle: game given up (mode; tries; number) |
| `citadle_free` | Citadle: free game started |
| `citadle_shared` | Citadle: result shared (how: copy, share, x or bluesky; mode) |
| `citadle_board_signed` | Citadle: entry on the day's leaderboard (member: signed in with Discord; tries) |
| `citadle_ship_opened` | Citadle: ship page opened from the end window (ship) |
| `citadle_help_opened` | Citadle: « Comment jouer » (how to play) unfolded |
| `citadle_yesterday_viewed` | Citadle: « Hier » (yesterday) tab of the leaderboard opened |
| `fragment_started` | Fragment: first guess of a game (mode: daily or free; kind: ships, gear or places; number: the day's number) |
| `fragment_guess` | Fragment: a guess (mode; kind; try: its rank; item: what was guessed) |
| `fragment_won` | Fragment: picture recognized (mode; kind; tries; number; streak: days found in a row) |
| `fragment_gave_up` | Fragment: game given up (mode; kind; tries) |
| `fragment_free` | Fragment: free game started (kind) |
| `fragment_kind_changed` | Fragment: switch from ships to weapons and armor, or back (kind) |
| `fragment_shared` | Fragment: result shared (how: copy, share, x or bluesky; mode; kind) |
| `fragment_board_signed` | Fragment: entry on the day's leaderboard (member: signed in with Discord; tries) |
| `fragment_item_opened` | Fragment: item page opened from the end window (item) |
| `fragment_help_opened` | Fragment: « Comment jouer » unfolded |
| `fragment_yesterday_viewed` | Fragment: « Hier » tab of the leaderboard opened |
| `echo_started` | Écho: first guess of a game (mode: daily or free; number: the day's number) |
| `echo_guess` | Écho: a guess (mode; try: its rank; item: the ship guessed) |
| `echo_won` | Écho: ship recognized by its sound (mode; tries; number; streak: days found in a row) |
| `echo_gave_up` | Écho: game given up (mode; tries) |
| `echo_free` | Écho: free game started |
| `echo_played` | Écho: sound played (step: its rank, 1 to 4) |
| `echo_hint` | Écho: hint revealed (mode; hint: maker or size) |
| `echo_shared` | Écho: result shared (how: copy, share, x or bluesky; mode) |
| `echo_board_signed` | Écho: entry on the day's leaderboard (member: signed in with Discord; tries) |
| `echo_item_opened` | Écho: ship page opened from the end window (item) |
| `echo_help_opened` | Écho: « Comment jouer » unfolded |
| `echo_yesterday_viewed` | Écho: « Hier » tab of the leaderboard opened |
| `game_shortcut_opened` | A daily game opened from the header or the phone menu (game: citadle, fragment or echo; from: header or drawer) |
| `timer_started` | Timer started (timer: its id, `perso` for the player's own; group, custom, synced, edited) |
| `timer_custom_created` | Custom timer created (kind: countdown, phases, loop) |
| `timer_synced` | Executive hangar timer set to what the player sees in the game (timer) |
| `session_planned` | « Ma session » (my session): a session plan displayed (start, budget, group, activity, level) |
| `page_width_changed` | Page width changed (wide: extended or standard) |
| `nav_panel_toggled` | Pages panel folded or reopened beside the rail (open, by: the button or a page picked) |
| `favorite_toggled` | Page added to or removed from the favorites (app, pinned, count) |
| `site_guide` | Site guide (action: started, completed, closed, lang; step) |
| `bug_report_sent` | Bug report sent (with_element) |
| `feedback_sent` | Feedback sent (mood: good, tip, improve) |
| `app_installed` | Site installed as an app |
| `desktop_download` | Desktop app installer downloaded (os: windows or linux; from: page, home, footer) |
| `telemetry_cta` | Link to the telemetry guide followed (from: where it was: companion-hero, companion-promo, home, ship, guides, shortcuts, alpha-5, fleet…) |

`events.ts` still declares `reading_mode_changed` and `page_tour`, but the site no longer sends them: the reading mode and the page tours are gone.

To add an event, declare it in `src/lib/analytics/events.ts`, then call `track('my_event', { … })` from `src/lib/analytics/client.ts`.

## Privacy

- `cookieless_mode: 'always'`: PostHog writes nothing in the browser. Visitors are counted with a hash computed on PostHog's servers. That hash changes every day, so it cannot tell who comes back.
- To know who comes back, the site keeps the list of the last 7 days of visits in the browser (`lc-visit-days`, `src/lib/analytics/visits.ts`) and only sends the number (`visit_days_7d`), never the dates or an identifier. The privacy page says so.
- `person_profiles: 'never'`: no profile, no identification.
- No autocapture, session recording or surveys.
- Requests go through the site's own address (`/ingest`, see `next.config.ts`) to PostHog's EU cloud, so the browser contacts no third party.
- The footer says so: « Mesure d’audience sans cookie ni profil, données hébergées en Europe. » (analytics with no cookie or profile, data hosted in Europe).
- Robots and automated browsers are not counted.
