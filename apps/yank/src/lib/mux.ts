type Bunny = typeof import("mediabunny");
type Input = InstanceType<Bunny["Input"]>;
type Output = InstanceType<Bunny["Output"]>;

function untilAborted<T>(
  promise: Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (!signal) return promise;
  signal.throwIfAborted();
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    promise
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", onAbort));
  });
}

async function copyTracks(
  bunny: Bunny,
  videoInput: Input,
  audioInput: Input,
  output: Output,
  signal?: AbortSignal,
  onTime?: (seconds: number) => void,
): Promise<void> {
  const drop = () => {
    videoInput.dispose();
    audioInput.dispose();
  };
  signal?.addEventListener("abort", drop, { once: true });
  try {
    await copyPackets(bunny, videoInput, audioInput, output, signal, onTime);
  } finally {
    signal?.removeEventListener("abort", drop);
  }
}

async function copyPackets(
  bunny: Bunny,
  videoInput: Input,
  audioInput: Input,
  output: Output,
  signal?: AbortSignal,
  onTime?: (seconds: number) => void,
): Promise<void> {
  const {
    EncodedAudioPacketSource,
    EncodedPacketSink,
    EncodedVideoPacketSource,
  } = bunny;
  const [videoTrack, audioTrack] = await untilAborted(
    Promise.all([
      videoInput.getPrimaryVideoTrack(),
      audioInput.getPrimaryAudioTrack(),
    ]),
    signal,
  );
  if (!videoTrack?.codec)
    throw new Error("Couldn't read the video. Try another quality.");
  if (!audioTrack?.codec) throw new Error("Couldn't read the video's sound.");

  const videoSource = new EncodedVideoPacketSource(videoTrack.codec);
  const audioSource = new EncodedAudioPacketSource(audioTrack.codec);
  output.addVideoTrack(videoSource);
  output.addAudioTrack(audioSource);
  const stop = () => void output.cancel().catch(() => {});
  signal?.addEventListener("abort", stop, { once: true });
  try {
    await output.start();

    const [videoConfig, audioConfig] = await Promise.all([
      videoTrack.getDecoderConfig(),
      audioTrack.getDecoderConfig(),
    ]);
    if (!videoConfig || !audioConfig)
      throw new Error("Couldn't read the video. Try another quality.");

    await Promise.all([
      (async () => {
        let first = true;
        for await (const packet of new EncodedPacketSink(
          videoTrack,
        ).packets()) {
          signal?.throwIfAborted();
          await videoSource.add(
            packet,
            first ? { decoderConfig: videoConfig } : undefined,
          );
          first = false;
          onTime?.(packet.timestamp);
        }
      })(),
      (async () => {
        let first = true;
        for await (const packet of new EncodedPacketSink(
          audioTrack,
        ).packets()) {
          signal?.throwIfAborted();
          await audioSource.add(
            packet,
            first ? { decoderConfig: audioConfig } : undefined,
          );
          first = false;
        }
      })(),
    ]);
    signal?.throwIfAborted();
    await output.finalize();
    signal?.throwIfAborted();
  } catch (e) {
    stop();
    signal?.throwIfAborted();
    throw e;
  } finally {
    signal?.removeEventListener("abort", stop);
  }
}

export async function joinTracks(
  video: Blob,
  audio: Blob,
  signal?: AbortSignal,
): Promise<Blob> {
  const bunny = await import("mediabunny");
  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    Input,
    Mp4OutputFormat,
    Output,
  } = bunny;
  const videoInput = new Input({
    source: new BlobSource(video),
    formats: ALL_FORMATS,
  });
  const audioInput = new Input({
    source: new BlobSource(audio),
    formats: ALL_FORMATS,
  });
  try {
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: "in-memory" }),
      target: new BufferTarget(),
    });
    await copyTracks(bunny, videoInput, audioInput, output, signal);
    const buffer = output.target.buffer;
    if (!buffer) throw new Error("Couldn't join the video and its sound.");
    return new Blob([buffer], { type: "video/mp4" });
  } finally {
    videoInput.dispose();
    audioInput.dispose();
  }
}

function sequential(file: WritableStream<Uint8Array>) {
  const writer = file.getWriter();
  let written = 0;
  const fail = (reason: unknown) => writer.abort(reason).catch(() => {});
  const stream = new WritableStream<{
    data: Uint8Array<ArrayBuffer>;
    position: number;
  }>({
    async write({ data, position }) {
      if (position !== written)
        throw new Error("Couldn't write the video in order.");
      await writer.write(data);
      written += data.byteLength;
    },
    close: () => writer.close(),
    abort: fail,
  });
  return { stream, fail };
}

export async function joinTracksTo(
  videoHref: string,
  audioHref: string,
  file: WritableStream<Uint8Array>,
  {
    durationMs,
    progress,
    signal,
  }: {
    durationMs?: number;
    progress: (fraction: number | null) => void;
    signal?: AbortSignal;
  },
): Promise<void> {
  const bunny = await import("mediabunny");
  const {
    ALL_FORMATS,
    Input,
    Mp4OutputFormat,
    Output,
    StreamTarget,
    UrlSource,
  } = bunny;
  const videoInput = new Input({
    source: new UrlSource(videoHref),
    formats: ALL_FORMATS,
  });
  const audioInput = new Input({
    source: new UrlSource(audioHref),
    formats: ALL_FORMATS,
  });
  const target = sequential(file);
  try {
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: "fragmented" }),
      target: new StreamTarget(target.stream, { chunked: true }),
    });
    progress(durationMs ? 0 : null);
    await copyTracks(bunny, videoInput, audioInput, output, signal, (t) => {
      if (durationMs) progress(Math.min(1, (t * 1000) / durationMs));
    });
  } catch (e) {
    await target.fail(e);
    throw e;
  } finally {
    videoInput.dispose();
    audioInput.dispose();
  }
}

export async function pullAudio(
  video: Blob,
  signal?: AbortSignal,
): Promise<Blob> {
  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    EncodedAudioPacketSource,
    EncodedPacketSink,
    Input,
    Mp4OutputFormat,
    Output,
  } = await import("mediabunny");

  const input = new Input({
    source: new BlobSource(video),
    formats: ALL_FORMATS,
  });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track?.codec) throw new Error("This video has no sound.");

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: "in-memory" }),
      target: new BufferTarget(),
    });
    const source = new EncodedAudioPacketSource(track.codec);
    output.addAudioTrack(source);
    const stop = () => void output.cancel().catch(() => {});
    signal?.addEventListener("abort", stop, { once: true });
    try {
      await output.start();
      const config = await track.getDecoderConfig();
      if (!config) throw new Error("Couldn't read the video's sound.");

      let first = true;
      for await (const packet of new EncodedPacketSink(track).packets()) {
        signal?.throwIfAborted();
        await source.add(packet, first ? { decoderConfig: config } : undefined);
        first = false;
      }
      signal?.throwIfAborted();
      await output.finalize();
      signal?.throwIfAborted();
      const buffer = output.target.buffer;
      if (!buffer) throw new Error("Couldn't pull the sound out.");
      return new Blob([buffer], { type: "audio/mp4" });
    } catch (e) {
      stop();
      signal?.throwIfAborted();
      throw e;
    } finally {
      signal?.removeEventListener("abort", stop);
    }
  } finally {
    input.dispose();
  }
}
