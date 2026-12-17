import type { Metadata } from "next";
import { getWorkspacePageMetadata } from "@/lib/workspace-metadata";
import WorkspaceApp from "../_components/WorkspaceApp";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "智能抠图", ...(await getWorkspacePageMetadata("cutout")) };
}

export default function CutoutPage() {
  return <WorkspaceApp />;
}
