# Image editor storage deployment

The editor stores three files per successful job:

- `data/uploads/<job-id>-original.<ext>`: untouched source image
- `data/results/<job-id>-mask.png`: Photoroom alpha mask
- `data/results/<job-id>-edited.png`: final PNG, written when the user exports

The database stores relative paths. User-facing file routes check the authenticated owner before reading or deleting any file.

## One-time server preparation

Run from the server:

```bash
cd /www/wwwroot/nobe
mkdir -p data/uploads data/results
chown -R 1001:1001 data/uploads data/results
chmod 750 data/uploads data/results
```

The Next.js container runs as UID/GID 1001. Do not change ownership of `data/postgres`; that directory belongs to PostgreSQL.

## Database and container update

After the new code has passed a build check:

```bash
cd /www/wwwroot/nobe
docker compose build web
docker compose run --rm --entrypoint sh web -c "npx --yes prisma@6.19.0 db push"
docker compose up -d
docker compose logs --tail=100 web
```

The Prisma schema adds nullable `maskPath` and makes `resultPath` nullable so older rows remain compatible. Older jobs created before file persistence have placeholder paths and cannot be reopened; they can be deleted from the history page.

## Nginx upload and timeout limits

In the Nginx server block for `nobe.cc`, set:

```nginx
client_max_body_size 100m;
proxy_read_timeout 120s;
proxy_send_timeout 120s;
```

Reload Nginx after saving. The application upload limit remains 20 MB by default; `MAX_UPLOAD_MB` can override it in `.env`.

## Backups

Back up PostgreSQL plus both `data/uploads` and `data/results`. A database-only backup is insufficient because job rows refer to files stored on disk.
