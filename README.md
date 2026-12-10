# Nobe

A focused, high-fidelity background removal web app.

## Stack

- Next.js App Router + TypeScript + Tailwind CSS
- PostgreSQL + Prisma
- Better Auth (email/password; email verification can be enabled when SMTP is configured)
- Photoroom API provider, called only from the server
- Docker Compose with persistent data under `/www/nobe/data`

## Status

Initial project scaffold. Configure the environment variables in `.env` before running in production. Never commit API keys or production secrets.

## Development

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

See `DEPLOY.md` for Ubuntu 24.04 deployment instructions.
