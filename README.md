# Nobe

A focused, high-fidelity background removal and image-editing web app.

## Stack

- Next.js App Router + TypeScript + Tailwind CSS
- PostgreSQL + Prisma
- Better Auth (email/password; email verification can be enabled when SMTP is configured)
- Photoroom API provider, called only from the server
- Docker Compose with persistent data under `/www/wwwroot/nobe/data`

## Product direction

- Clean, premium white interface.
- Minimal and Professional editor modes, sharing the same image and edit state.
- Background removal with non-destructive mask-based editing where the provider supports it.
- Account-scoped history, downloads and deletion.
- Points and referral rewards.
- Admin tools for users, points, referrals, usage and errors.

## Status

Initial project scaffold. The full product features above are planned and are not all implemented yet. Configure the environment variables in `.env` before running in production. Never commit API keys or production secrets.

## Development

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

See `DEPLOY.md` for Ubuntu 24.04 deployment instructions.
