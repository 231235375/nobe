import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getAdminAccess() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { authenticated: false, isAdmin: false };
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, role: true },
  });
  const configuredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return {
    authenticated: true,
    isAdmin: user?.role === "admin" || (!!configuredAdmin && user?.email.toLowerCase() === configuredAdmin),
  };
}

export async function isAdmin() {
  return (await getAdminAccess()).isAdmin;
}
