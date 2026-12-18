import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import WorkspaceBottomNav from "./_components/WorkspaceBottomNav";
import WorkspaceApp from "./_components/WorkspaceApp";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" } }).catch(() => null);
  const siteName = settings?.siteName?.trim() || "Nobe";
  return {
    title: {
      default: `工作台 - ${siteName}`,
      template: `%s - ${siteName}`,
    },
  };
}

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <WorkspaceApp />
      {children}
      <WorkspaceBottomNav />
    </>
  );
}
