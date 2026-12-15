export default function VideoRouteLoading() {
  return (
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-6 dark:bg-[#071321]">
      <div className="mx-auto max-w-6xl animate-pulse">
        <div className="h-12 rounded-xl bg-slate-200/70 dark:bg-white/10" />
        <div className="mt-8 h-8 w-48 rounded-lg bg-slate-200/70 dark:bg-white/10" />
        <div className="mt-3 h-4 w-72 max-w-full rounded bg-slate-200/70 dark:bg-white/10" />
        <div className="mt-8 grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
          <div className="h-[360px] rounded-3xl bg-white dark:bg-[#0d2032]" />
          <div className="h-[360px] rounded-3xl bg-white dark:bg-[#0d2032]" />
        </div>
      </div>
    </main>
  );
}
