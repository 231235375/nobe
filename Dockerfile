FROM node:24-bookworm-slim

ENV NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=2048
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@11.28.12 --activate

COPY . .
RUN pnpm install --frozen-lockfile
RUN DATABASE_URL="postgresql://nobe:nobe@localhost:5432/nobe?schema=public" pnpm --filter web prisma:generate
RUN DATABASE_URL="postgresql://nobe:nobe@localhost:5432/nobe?schema=public" pnpm --filter web build

EXPOSE 3000
CMD ["pnpm", "--filter", "web", "start"]
