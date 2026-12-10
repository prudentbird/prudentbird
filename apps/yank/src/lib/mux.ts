export async function joinTracks(
  video: Blob,
  audio: Blob,
  signal?: AbortSignal,
): Promise<Blob> {
  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    EncodedAudioPacketSource,
    EncodedPacketSink,
    EncodedVideoPacketSource,
    Input,
    Mp4OutputFormat,
    Output,
  } = await import("mediabunny");

  const videoInput = new Input({
    source: new BlobSource(video),
    formats: ALL_FORMATS,
  });
  const audioInput = new Input({
    source: new BlobSource(audio),
    formats: ALL_FORMATS,
  });
  try {
    const [videoTrack, audioTrack] = await Promise.all([
      videoInput.getPrimaryVideoTrack(),
      audioInput.getPrimaryAudioTrack(),
    ]);
    if (!videoTrack?.codec)
      throw new Error("Couldn't read the video. Try another quality.");
    if (!audioTrack?.codec) throw new Error("Couldn't read the video's sound.");

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: "in-memory" }),
      target: new BufferTarget(),
    });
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
      const buffer = output.target.buffer;
      if (!buffer) throw new Error("Couldn't join the video and its sound.");
      return new Blob([buffer], { type: "video/mp4" });
    } catch (e) {
      stop();
      signal?.throwIfAborted();
      throw e;
    } finally {
      signal?.removeEventListener("abort", stop);
    }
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
