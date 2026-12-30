# the site as one docker image, run by docker compose.
# The image holds no secret: the server gets them at start (its .env). Only the public settings that the build
# writes into the pages come in as build arguments.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# without data-snapshot/ the site falls back to the tiny fake set of mocks/ (src/lib/data-dir.ts): an image built like
# that must never go online (16/12/2026: 2 Wikelo trades, ship sheets in 404, broken pictures). ALLOW_MOCKS=1 to build
# one anyway, for a local try
ARG ALLOW_MOCKS=
RUN if [ ! -s data-snapshot/ships.json ] && [ -z "$ALLOW_MOCKS" ]; then \
      echo "No data-snapshot/: the image would only have the fake data of mocks/ (ALLOW_MOCKS=1 to build it anyway)." >&2; \
      exit 1; \
    fi
ARG NEXT_PUBLIC_SITE_URL=https://www.citadelsc.com
ARG NEXT_PUBLIC_POSTHOG_KEY=
ARG NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=
ARG GOOGLE_SITE_VERIFICATION=
ARG BING_SITE_VERIFICATION=
ARG ACCOUNTS_OPEN=
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_POSTHOG_KEY=$NEXT_PUBLIC_POSTHOG_KEY \
    NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=$NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN \
    GOOGLE_SITE_VERIFICATION=$GOOGLE_SITE_VERIFICATION \
    BING_SITE_VERIFICATION=$BING_SITE_VERIFICATION \
    ACCOUNTS_OPEN=$ACCOUNTS_OPEN \
    STANDALONE=1 \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
# HOSTNAME 0.0.0.0: the server answers on every interface, and builds its own urls (the rewrites of src/proxy.ts) on it
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    NEXT_TELEMETRY_DISABLED=1 \
    IMAGE_STORE_DIR=/data/img
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
RUN mkdir -p /data/img /data/garde && chown node:node /data/img /data/garde
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/robots.txt').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server.js"]
