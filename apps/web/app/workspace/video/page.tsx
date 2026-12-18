import type { Metadata } from "next";
import { getWorkspacePageMetadata } from "@/lib/workspace-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return getWorkspacePageMetadata("video");
}

export default function VideoPage() {
  return null;
}
