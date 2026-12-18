import type { Metadata } from "next";
import { getWorkspacePageMetadata } from "@/lib/workspace-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return getWorkspacePageMetadata("ecommerce");
}

export default function EcommerceWorkspacePage() {
  return null;
}
