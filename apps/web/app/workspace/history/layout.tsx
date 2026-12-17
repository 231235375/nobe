import type { Metadata } from "next";
import { getWorkspacePageMetadata } from "@/lib/workspace-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "处理历史", ...(await getWorkspacePageMetadata("history")) };
}

export default function WorkspaceHistoryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
