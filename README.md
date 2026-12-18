# Nobe

Nobe is an online AI background-removal service being developed from the open-source [NoBG](https://github.com/itskdhere/NoBG) project.

## Current migration status

- Original NoBG frontend, shared UI components, assets, and MIT license are retained.
- Chinese/English language switching has been added to the landing page, authentication screens, and workspace.
- Docker Compose foundation is included for Next.js, PostgreSQL, and Redis.
- The new stack uses a separate Compose project, separate database volumes, and host port `3001` so it can be tested alongside an existing Nobe deployment.
- The Rembg worker and UploadThing integration have been removed. Background removal now calls the Photoroom Remove Background API from the server.
- Email/password registration and login are enabled. New accounts receive 10 points; each successful removal costs 1 point, and failed processing is refunded.
- Images are stored on a persistent Docker volume and served through authenticated private routes. Supported uploads are PNG, JPEG, WEBP and HEIC, up to 50 MB per image; the upload picker matches these formats.
- Image processing is rate-limited to 20 requests per user per minute to protect the API account.
- Referral links are supported. A referral code must be applied within 24 hours of registration and before the first successful removal. After that first successful removal, the inviter receives 10 points and the invited user receives 5 points; self-referrals and repeat bindings are rejected.
- Admin dashboard includes user/image/invitation summaries and audited manual point adjustments; access is restricted by `ADMIN_EMAIL` or the database admin role.
- Point balances and transaction records are exposed to the workspace; referral links and reward status are visible to users.
- A browser-based editor is available from processed-image and history cards, with transparent/color backgrounds, opacity, rotation, scale, centered crop, edge expansion/shrink, feathering, reset, and PNG export. Editing is local in the browser and does not overwrite the saved original.
- CI runs dependency installation, Prisma client generation, PostgreSQL migrations, Docker Compose validation, TypeScript checks, and a production Next.js build. This does not replace a live Photoroom API integration test.

Set `PHOTOROOM_API_KEY` in `.env` before testing image processing. Never expose this key in browser code or commit it to GitHub.

## Run with Docker Compose

1. Copy `.env.example` to `.env`.
2. Set a strong `POSTGRES_PASSWORD` and `BETTER_AUTH_SECRET`. Use a hex-only database password (for example, `openssl rand -hex 24`) because the password is embedded in the PostgreSQL connection URL; a base64 password may contain URL-special characters.
3. Set `PHOTOROOM_API_KEY` and `ADMIN_EMAIL` in `.env` (the admin email must be the email used by your administrator account).
4. Build and start the new test stack:

```bash
docker compose up -d --build
```

The new web container listens on `127.0.0.1:3001`. It does not replace or stop an existing service listening on port `3000`. Clone the repository into a separate directory on the mounted data disk, for example `/www/wwwroot/nobe-next`. Docker Compose stores PostgreSQL, Redis and image files under that directory's `data/` folder (bind mounts), so these files remain on the `/www` data disk and outside the Docker image. Do not put the new checkout over the currently running site before testing.

When routing the test domain through Nginx, set the request body limit and upstream timeout to support large images and API processing:

```nginx
client_max_body_size 55m;
proxy_read_timeout 190s;
proxy_send_timeout 190s;
```

Keep the Photoroom API key only in the server-side `.env` file.

Useful commands:

```bash
docker compose ps
docker compose logs -f web
docker compose down
```

`docker compose down` stops the containers but keeps all data in `./data/`. Do not delete that directory unless you intentionally want to erase the database, Redis state, and stored images.

## Upstream license

NoBG is distributed under the MIT License. The original copyright notice is retained in [LICENSE](LICENSE). Keep that notice in copies and substantial portions of the software.
