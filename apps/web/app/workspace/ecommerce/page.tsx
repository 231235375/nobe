import type { Metadata } from "next";
import { getWorkspacePageMetadata } from "@/lib/workspace-metadata";
import WorkspaceApp from "../_components/WorkspaceApp";

export async function generateMetadata(): Promise<Metadata> {
  return getWorkspacePageMetadata("ecommerce");
}

export default function EcommerceWorkspacePage() {
  return <WorkspaceApp />;
}
