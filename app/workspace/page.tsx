import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Workspace } from "@/components/workspace";

export const dynamic = "force-dynamic";

export default async function WorkspacePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      credits: true,
      jobs: {
        orderBy: { createdAt: "desc" },
        take: 12,
        select: { id: true, originalName: true, status: true, createdAt: true },
      },
    },
  });
  if (!user) redirect("/login");

  return <Workspace user={{ name: user.name, email: user.email, credits: user.credits, jobs: user.jobs.map(job => ({ ...job, createdAt: job.createdAt.toISOString() })) }} />;
}
