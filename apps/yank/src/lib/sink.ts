export const STREAM_OVER = 300 * 1024 * 1024;

interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: { description?: string; accept: Record<string, string[]> }[];
}

type SavePicker = (options?: SaveFilePickerOptions) => Promise<{
  createWritable(): Promise<WritableStream<Uint8Array>>;
}>;

function picker(): SavePicker | undefined {
  const fn = (window as { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  return typeof fn === "function" ? fn.bind(window) : undefined;
}

function canStreamToDisk(): boolean {
  return !!picker();
}

async function pickFile(
  name: string,
  type: string,
): Promise<WritableStream<Uint8Array>> {
  const ext = name.match(/\.\w+$/)?.[0] ?? ".mp4";
  const handle = await picker()!({
    suggestedName: name,
    types: [{ accept: { [type]: [ext] } }],
  });
  return handle.createWritable();
}

const WAIT = 5000;

let registered: Promise<ServiceWorker | null> | undefined;

function within<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => window.setTimeout(() => resolve(fallback), ms)),
  ]);
}

function activated(reg: ServiceWorkerRegistration): Promise<ServiceWorker> {
  if (reg.active) return Promise.resolve(reg.active);
  const sw = (reg.installing ?? reg.waiting)!;
  return new Promise((resolve) =>
    sw.addEventListener("statechange", () => {
      if (sw.state === "activated") resolve(sw);
    }),
  );
}

function saver(): Promise<ServiceWorker | null> {
  if (!("serviceWorker" in navigator) || !window.isSecureContext)
    return Promise.resolve(null);
  registered ??= within(
    navigator.serviceWorker
      .register("/save/sw.js", { scope: "/save/" })
      .then(activated),
    WAIT,
    null,
  ).catch(() => null);
  const pending = registered;
  void pending.then((sw) => {
    if (!sw && registered === pending) registered = undefined;
  });
  return pending;
}

async function throughWorker(
  name: string,
  type: string,
  signal?: AbortSignal,
): Promise<WritableStream<Uint8Array> | null> {
  const sw = await saver();
  if (!sw) return null;

  const id = crypto.randomUUID();
  const { port1: port, port2 } = new MessageChannel();
  let credits = 0;
  let cancelled = false;
  let wake: (() => void) | null = null;
  let started: (ok: boolean) => void = () => {};
  const ready = new Promise<boolean>((resolve) => (started = resolve));
  port.onmessage = ({ data }: MessageEvent<{ type: string }>) => {
    if (data.type === "started") started(true);
    else if (data.type === "pull") credits++;
    else if (data.type === "cancel") cancelled = true;
    wake?.();
    wake = null;
  };
  sw.postMessage({ type: "save", id, name, mime: type }, [port2]);

  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.src = `/save/${id}/${encodeURIComponent(name)}`;
  document.body.append(frame);

  const startAborted = () => started(false);
  signal?.addEventListener("abort", startAborted, { once: true });
  const ok = await within(ready, WAIT, false);
  signal?.removeEventListener("abort", startAborted);
  if (!ok || signal?.aborted) {
    port.postMessage({ type: "abort" });
    port.close();
    frame.remove();
    signal?.throwIfAborted();
    return null;
  }

  const ping = window.setInterval(
    () => sw.postMessage({ type: "ping" }),
    10_000,
  );
  const done = () => {
    window.clearInterval(ping);
    window.setTimeout(() => {
      port.close();
      frame.remove();
    }, 60_000);
  };
  signal?.addEventListener(
    "abort",
    () => {
      if (!cancelled) port.postMessage({ type: "abort" });
      cancelled = true;
      wake?.();
      wake = null;
      done();
    },
    { once: true },
  );
  const stopped = () =>
    new DOMException("The download was cancelled.", "AbortError");

  return new WritableStream<Uint8Array>({
    async write(chunk) {
      while (!credits && !cancelled)
        await new Promise<void>((resolve) => (wake = resolve));
      if (cancelled) throw stopped();
      credits--;
      const copy = chunk.slice();
      port.postMessage({ type: "chunk", chunk: copy }, [copy.buffer]);
    },
    close() {
      port.postMessage({ type: "end" });
      done();
    },
    abort() {
      port.postMessage({ type: "abort" });
      done();
    },
  });
}

export function openBigFile(
  name: string,
  type: string,
  signal?: AbortSignal,
): Promise<WritableStream<Uint8Array> | null> {
  if (canStreamToDisk()) return pickFile(name, type);
  return throughWorker(name, type, signal);
}
