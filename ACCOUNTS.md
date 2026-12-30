# Accounts (Discord sign-in and online backup)

Accounts are optional: the site works the same without them. They open (the `/account` page and its menu entry) once the
settings below exist. An image built without these secrets also needs `ACCOUNTS_OPEN=1` at build time.

| Setting (server environment) | Value |
| --- | --- |
| `DATABASE_URL` | address of a Postgres database |
| `BETTER_AUTH_SECRET` | a long random value (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | `https://www.citadelsc.com` |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | an application created on discord.com/developers/applications |

In the Discord application, under OAuth2, add the redirect address
`https://www.citadelsc.com/api/auth/callback/discord`
(and `http://localhost:3000/api/auth/callback/discord` to try it at home).

The tables (those of Better Auth, and `user_data` with one JSON document per account) are created on the first sign-in
request. `npm run account:db` (in `app/`, with the settings in the environment) does the same by hand.

The browser stays the source. The account keeps a merged copy of it (`app/src/lib/account/doc.ts` and `sync.ts`).
Nothing is sent for a visitor without an account.

## What is kept online, and nothing else

- **Account:** Discord username, email address (an account needs one; it is never used to write to anyone), Discord ID,
  encrypted Discord tokens. No avatar and no IP address; the session keeps the browser type.
- **Copy:** fleet and Armada, CCU chains, Wikelo progress, owned blueprints and armor, timer settings, mining setups and
  refining orders, preferences (theme, language, view, favorites, folded sections), page layouts and the dashboard.
- **Not copied:** the cart, the comparison, the cargo plan, running timers, timer alerts, and the name typed to share a
  fleet.
- **Limits:** 256 KB per account, allowed keys only (`SYNC_GROUPS` and `NOT_SYNCED` in `app/src/lib/backup.ts`).
