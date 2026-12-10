import { randomBytes } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";

function createInviteCode() {
  return randomBytes(5).toString("hex").toUpperCase();
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: {
        type: ["user", "admin"],
        required: false,
        defaultValue: "user",
        input: false,
      },
      credits: {
        type: "number",
        required: false,
        defaultValue: 10,
        input: false,
      },
      inviteCode: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            role:
              process.env.ADMIN_EMAIL &&
              user.email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase()
                ? "admin"
                : "user",
            credits: 10,
            inviteCode: createInviteCode(),
          },
        }),
        after: async (user) => {
          await prisma.creditTransaction.upsert({
            where: { idempotencyKey: `signup:${user.id}` },
            update: {},
            create: {
              userId: user.id,
              amount: 10,
              type: "signup_bonus",
              description: "新用户注册赠送",
              idempotencyKey: `signup:${user.id}`,
            },
          });
        },
      },
    },
  },
  trustedOrigins: [process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"],
});
