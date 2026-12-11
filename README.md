# Nobe

Nobe is an online AI background-removal service being developed from the open-source [NoBG](https://github.com/itskdhere/NoBG) project.

## Current migration status

- Original NoBG frontend, shared UI components, assets, and MIT license are retained.
- Chinese/English language switching has been added to the landing page, authentication screens, and workspace.
- Docker Compose foundation is included for Next.js, PostgreSQL, and Redis.
- The new stack uses a separate Compose project, separate database volumes, and host port `3001` so it can be tested alongside an existing Nobe deployment.
- The original Rembg/UploadThing processing pipeline is still present in the source and has **not** yet been replaced. Do not start the legacy CPU worker on the 4-core/4GB production server.
- Email/password authentication, Photoroom API processing, local/MinIO storage, points, invitations, and admin tools are planned for later stages.

## Run with Docker Compose

1. Copy `.env.example` to `.env`.
2. Set a strong `POSTGRES_PASSWORD` and `BETTER_AUTH_SECRET`.
3. Build and start the new test stack:

```bash
docker compose up -d --build
```

The new web container listens on `127.0.0.1:3001`. It does not replace or stop an existing service listening on port `3000`.

Useful commands:

```bash
docker compose ps
docker compose logs -f web
docker compose down
```

Do not run `docker compose down -v` unless you intentionally want to delete the new stack's database and Redis volumes.

## Upstream license

NoBG is distributed under the MIT License. The original copyright notice is retained in [LICENSE](LICENSE). Keep that notice in copies and substantial portions of the software.
