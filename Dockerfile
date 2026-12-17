# syntax=docker/dockerfile:1.7
FROM node:24-bookworm-slim

ENV NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=1536
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN corepack enable && corepack prepare pnpm@11.28.12 --activate
RUN pnpm config set registry https://registry.npmmirror.com && pnpm config set store-dir /pnpm/store

# Copy only dependency manifests first so source changes do not invalidate the install layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/eslint-config/package.json ./packages/eslint-config/package.json
COPY packages/typescript-config/package.json ./packages/typescript-config/package.json
COPY packages/ui/package.json ./packages/ui/package.json

# Reuse the pnpm package store across Docker builds.
RUN --mount=type=cache,id=nobe-pnpm-store,target=/pnpm/store pnpm install --frozen-lockfile --network-concurrency 2 --child-concurrency 1

# Copy application source only after dependencies have been installed.
COPY . .

RUN DATABASE_URL="postgresql://nobe:nobe@localhost:5432/nobe?schema=public" pnpm --filter web prisma:generate
RUN DATABASE_URL="postgresql://nobe:nobe@localhost:5432/nobe?schema=public" REDIS_URL="redis://127.0.0.1:6379" BETTER_AUTH_SECRET="build-only-secret-not-for-production" BETTER_AUTH_URL="http://localhost:3000" pnpm --filter web build

EXPOSE 3000
CMD ["pnpm", "--filter", "web", "start"]
