import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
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
            const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
            if (adminEmail && user.email.toLowerCase() === adminEmail) {
              await tx.user.update({ where: { id: user.id }, data: { role: "admin" } });
            }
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
  plugins: [admin()],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
  },
});
