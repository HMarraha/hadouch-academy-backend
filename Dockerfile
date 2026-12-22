# syntax=docker/dockerfile:1

# ─── Base ─────────────────────────────────────────────────────────────────────
FROM node:24-alpine AS base
# openssl / libc6-compat are required by the Prisma CLI (schema engine)
RUN apk add --no-cache openssl libc6-compat tzdata
WORKDIR /app

# ─── Deps (all deps, incl. dev) ───────────────────────────────────────────────
FROM base AS deps
COPY package*.json ./
RUN npm ci

# ─── Dev: hot reload with tsx watch ───────────────────────────────────────────
FROM deps AS dev
ENV NODE_ENV=development
COPY . .
EXPOSE 3000
# generate client → apply migrations → seed catalog (idempotent) → watch
CMD ["sh", "-c", "npx prisma generate && npx prisma migrate deploy && npx tsx prisma/seed/seed.ts && npm run dev"]

# ─── Build: generate Prisma client + compile TypeScript ──────────────────────
FROM deps AS build
COPY . .
# prisma.config.ts needs DATABASE_URL to be set; generate never connects to it
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate \
 && npm run build

# ─── Prod: production runtime ─────────────────────────────────────────────────
FROM base AS prod
ENV NODE_ENV=production
ENV UPLOADS_DIR=/app/uploads
COPY package*.json ./
# prod deps + the Prisma CLI (a devDependency) so migrations can run on start
RUN npm ci --omit=dev \
 && npm install --no-save "prisma@$(node -p "require('./package.json').devDependencies.prisma")" \
 && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN mkdir -p /app/uploads && chown node:node /app/uploads
VOLUME ["/app/uploads"]
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:3000/api/health || exit 1
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/prisma/seed/seed.js && node dist/src/server.js"]
