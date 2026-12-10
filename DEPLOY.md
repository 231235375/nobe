# Ubuntu 24.04 deployment

The project code and persistent data are kept under `/www/wwwroot/nobe`.

1. Point the DNS A record for `nobe.cc` to your server.
2. Ensure Docker Engine and the Compose plugin are installed.
3. From the project directory, create persistent directories:
   `sudo mkdir -p /www/wwwroot/nobe/data/postgres /www/wwwroot/nobe/data/uploads /www/wwwroot/nobe/data/results /www/wwwroot/nobe/data/backups /www/wwwroot/nobe/logs`.
4. Copy `.env.example` to `.env`. Set strong unique values for `POSTGRES_PASSWORD` and `BETTER_AUTH_SECRET`, set `DATABASE_URL` to use the same database password, and add your Photoroom API key. Do not commit `.env`.
5. Build and start: `docker compose up -d --build`.
6. Apply schema: `docker compose exec web npx prisma db push`.
7. Put Nginx and TLS in front of `127.0.0.1:3000`; see your host's Nginx/Certbot procedure.

## Important current limitations

- This first scaffold has the upload and server-side Photoroom call path, but does not yet persist uploads/results or implement account-scoped history/admin screens.
- Email/password auth endpoints are configured, but the UI for sign-up/sign-in and email verification delivery still needs to be completed. SMTP is intentionally not configured yet.
- Validate Photoroom's current endpoint parameters and account entitlement with a real API key before production use.
- The provider currently returns a processed transparent PNG. This implementation does not claim to return an independent alpha mask or mathematically guarantee unchanged RGB pixels.
- Add rate limiting, request quotas, file signature inspection, image dimension limits, cleanup jobs, backups and monitoring before opening registration publicly.
