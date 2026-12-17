import type { Metadata } from "next";
import WorkspaceApp from "./_components/WorkspaceApp";

export const metadata: Metadata = { title: "工作台" };

export default function WorkspacePage() {
  return <WorkspaceApp />;
}
