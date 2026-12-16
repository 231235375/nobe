FROM node:24-bookworm-slim

ENV NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=2048
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN corepack enable && corepack prepare pnpm@11.28.12 --activate

COPY . .
RUN pnpm config set registry https://mirrors.aliyun.com/npm/
RUN pnpm install --frozen-lockfile
RUN DATABASE_URL="postgresql://nobe:nobe@localhost:5432/nobe?schema=public" pnpm --filter web prisma:generate
RUN DATABASE_URL="postgresql://nobe:nobe@localhost:5432/nobe?schema=public" REDIS_URL="redis://127.0.0.1:6379" BETTER_AUTH_SECRET="build-only-secret-not-for-production" BETTER_AUTH_URL="http://localhost:3000" pnpm --filter web build

EXPOSE 3000
CMD ["pnpm", "--filter", "web", "start"]
