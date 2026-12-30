// accounts need the four settings (database, secret, Discord app); the site works the same without them
// ACCOUNTS_OPEN=1 marks a build made without secrets (the docker image) that gets them at start
export const accountsConfigured = () =>
  process.env.ACCOUNTS_OPEN === '1' ||
  devLogin() ||
  Boolean(process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET && process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET)

// `next dev` with DEV_LOGIN=1 only: test accounts signed in without Discord, to try multiplayer features
// (organisations). Never in a production build
export const devLogin = () =>
  process.env.NODE_ENV !== 'production' && process.env.DEV_LOGIN === '1' && Boolean(process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET)
