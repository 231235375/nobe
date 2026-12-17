import WorkspaceBottomNav from "./_components/WorkspaceBottomNav";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <WorkspaceBottomNav />
    </>
  );
}
