import type { Metadata } from "next";
import WorkspaceApp from "../_components/WorkspaceApp";

export const metadata: Metadata = { title: "智能抠图" };

export default function CutoutPage() {
  return <WorkspaceApp />;
}
