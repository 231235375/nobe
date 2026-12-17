import type { Metadata } from "next";
import { getWorkspacePageMetadata } from "@/lib/workspace-metadata";
import WorkspaceHistoryClient from "./HistoryClient";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "处理历史", ...(await getWorkspacePageMetadata("history")) };
}

export default function WorkspaceHistoryPage() {
  return <WorkspaceHistoryClient />;
}
