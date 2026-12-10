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
