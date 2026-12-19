# Nobe

Nobe is an AI image workspace for background removal and image editing.

## Stack

- Next.js application in `apps/web`
- PostgreSQL with Prisma migrations
- Redis for rate limiting and task coordination
- Docker Compose for deployment
- Bria RMBG 3.0 for background removal
- Nano Banana 3 through GrsAI or BananaAPI
- Optional Aliyun OSS storage

## Requirements

- Node.js 24 or newer
- pnpm 11.28.12
- Docker Engine and Docker Compose

## Deployment

1. Copy `.env.example` to `.env`.
2. Set a strong `POSTGRES_PASSWORD`, a random `BETTER_AUTH_SECRET` (at least 32 characters), and the administrator email in `ADMIN_EMAIL`.
3. Set `BETTER_AUTH_URL` to the public site URL.
4. Configure Bria, GrsAI/BananaAPI and optional OSS credentials in the admin dashboard, or provide supported server-side environment variables.
5. Start or update the application:

```bash
docker compose up -d --build
```

The web container listens on port `3000` inside Docker and is published to `127.0.0.1:3000` on the host. PostgreSQL, Redis and image files use persistent bind mounts under `./data/`.

## Useful commands

```bash
pnpm install --frozen-lockfile
pnpm --filter web prisma:generate
pnpm --filter web typecheck
pnpm --filter web build
docker compose ps
docker compose logs -f web
```

The container runs `prisma migrate deploy` before starting the web server. Do not delete `./data/` when updating the application; it contains the database and stored images.

## CI

GitHub Actions validates dependency installation, Prisma client generation and migrations, Docker Compose configuration, the production Docker image, TypeScript, and the Next.js production build. A successful CI run does not replace live API-provider or production deployment checks.

## Upstream license

The original NoBG MIT license notice is retained in [LICENSE](LICENSE).
