import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";
import { redis, PREFIX } from "@/lib/redis";

const prefix = `${PREFIX}:better-auth`;

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secondaryStorage: {
    get: async (key) => {
      return await redis.get(`${prefix}:${key}`);
    },
    set: async (key, value, ttl) => {
      if (ttl) await redis.set(`${prefix}:${key}`, value, { EX: ttl });
      else await redis.set(`${prefix}:${key}`, value);
    },
    delete: async (key) => {
      await redis.del(`${prefix}:${key}`);
    },
    getAndDelete: async (key) => {
      return await redis.getDel(`${prefix}:${key}`);
    },
    increment: async (key, ttl) => {
      const k = `${prefix}:${key}`;
      // EXPIRE NX (Redis 7+) only sets the TTL when the key is first created
      const [value] = await redis
        .multi()
        .incr(k)
        .expire(k, ttl, "NX")
        .execTyped();
      return value;
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await prisma.$transaction(async (tx) => {
            await tx.pointsAccount.upsert({
              where: { userId: user.id },
              create: { userId: user.id, balance: 10 },
              update: {},
            });
            await tx.pointsTransaction.upsert({
              where: { transactionKey: `signup:${user.id}` },
              create: {
                userId: user.id,
                amount: 10,
                type: "signup_bonus",
                transactionKey: `signup:${user.id}`,
              },
              update: {},
            });
          });
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
  },
});
