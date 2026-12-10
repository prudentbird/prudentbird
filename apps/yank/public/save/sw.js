const jobs = new Map();

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("message", (event) => {
  const job = event.data;
  if (job?.type !== "save" || !event.ports[0]) return;
  event.waitUntil(
    new Promise((resolve) => {
      const timer = setTimeout(() => {
        jobs.delete(job.id);
        resolve();
      }, 30_000);
      jobs.set(job.id, {
        ...job,
        port: event.ports[0],
        claimed: () => {
          clearTimeout(timer);
          resolve();
        },
      });
    }),
  );
});

self.addEventListener("fetch", (event) => {
  const match = new URL(event.request.url).pathname.match(
    /^\/save\/([\w-]+)\//,
  );
  if (!match) return;
  const job = jobs.get(match[1]);
  jobs.delete(match[1]);
  if (!job) {
    event.respondWith(new Response("Not found", { status: 404 }));
    return;
  }

  job.claimed();
  const { port, name, mime } = job;
  let arrived = null;
  const body = new ReadableStream({
    start(controller) {
      port.onmessage = ({ data }) => {
        if (data.type === "chunk") controller.enqueue(data.chunk);
        else if (data.type === "end") controller.close();
        else if (data.type === "abort")
          controller.error(new Error("The download was cancelled."));
        else return;
        arrived?.();
        arrived = null;
      };
      port.postMessage({ type: "started" });
    },
    pull() {
      port.postMessage({ type: "pull" });
      return new Promise((resolve) => (arrived = resolve));
    },
    cancel() {
      port.postMessage({ type: "cancel" });
      port.close();
    },
  });

  event.respondWith(
    new Response(body, {
      headers: {
        "content-type": mime || "application/octet-stream",
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
        "x-content-type-options": "nosniff",
        "cache-control": "no-store",
      },
    }),
  );
});
