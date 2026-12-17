import WorkspaceBottomNav from "@/app/workspace/_components/WorkspaceBottomNav";

export default function VideoLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <WorkspaceBottomNav />
    </>
  );
}
