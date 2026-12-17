import type { Metadata } from "next";
import { getWorkspacePageMetadata } from "@/lib/workspace-metadata";
import WorkspaceApp from "@/app/workspace/_components/WorkspaceApp";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "图生视频", ...(await getWorkspacePageMetadata("workspace")) };
}

export default function VideoPage() {
  return <WorkspaceApp />;
}
