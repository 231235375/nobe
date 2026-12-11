export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { cleanupExpiredImages } = await import("./lib/image-retention");
  const runCleanup = () => {
    void cleanupExpiredImages().catch((error) => {
      console.error("Scheduled image retention cleanup failed:", error);
    });
  };

  runCleanup();
  const timer = setInterval(runCleanup, 15 * 60 * 1000);
  timer.unref?.();
}
