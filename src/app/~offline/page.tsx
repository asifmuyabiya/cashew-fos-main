export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-6 text-center">
      <h1 className="text-xl font-semibold">You&apos;re offline</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">This page isn&apos;t cached yet. Your recorded entries are saved locally and will sync when you reconnect.</p>
    </div>
  );
}
