// Background sync: replays queued offline mutations when connectivity returns.
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-mutations") event.waitUntil(replayQueue());
});
async function replayQueue() {
  const allClients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of allClients) client.postMessage({ type: "FLUSH_QUEUE" });
}
