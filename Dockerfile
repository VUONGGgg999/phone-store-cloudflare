# Stage 1: Build Frontend & Backend + Native SQLite module
FROM node:22-bookworm-slim AS builder

RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm config set fetch-retries 5 && npm config set fetch-retry-maxtimeout 20000 && npm config set maxsockets 4 \
 && npm ci --no-audit --no-fund --ignore-scripts \
 && sync \
 && npm rebuild better-sqlite3 esbuild

COPY tsconfig.json tsconfig.server.json vite.config.ts index.html ./
COPY public ./public
COPY src ./src

RUN npm run build && npm run build:server && npm prune --omit=dev

# Stage 2: Lean production image
FROM node:22-bookworm-slim AS runner

RUN apt-get update && apt-get install -y --no-install-recommends wget && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-server ./dist-server
COPY migrations ./migrations

RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null 2>&1 || exit 1

CMD ["node", "dist-server/index.js"]
