import type { Metadata } from "next";
import { getWorkspacePageMetadata } from "@/lib/workspace-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "工作台", ...(await getWorkspacePageMetadata("workspace")) };
}

export default function WorkspacePage() {
  return null;
}
