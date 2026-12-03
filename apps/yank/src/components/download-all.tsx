"use client";

import { ProgressButton } from "~/components/progress-button";
import { deliver, fetchWithProgress, saveBlob, toFile } from "~/lib/download";
import { zip } from "~/lib/zip";

export function DownloadAll({
  photos,
  name,
}: {
  photos: { name: string; href: string }[];
  name: string;
}) {
  return (
    <ProgressButton
      label="Download all"
      variant="secondary"
      run={async (progress, signal) => {
        const done = new Array<number>(photos.length).fill(0);
        const report = () =>
          progress(done.reduce((a, b) => a + b, 0) / photos.length);
        const files = await Promise.all(
          photos.map(async (p, i) => {
            const blob = await fetchWithProgress(
              p.href,
              (got, total) => {
                done[i] = total ? got / total : 0;
                report();
              },
              signal,
            );
            done[i] = 1;
            report();
            return toFile(blob, p.name);
          }),
        );
        if (signal.aborted) return;
        return deliver(files, async () => {
          const entries = await Promise.all(
            files.map(async (f) => ({
              name: f.name,
              data: new Uint8Array(await f.arrayBuffer()),
            })),
          );
          if (signal.aborted) return;
          saveBlob(zip(entries), name);
        });
      }}
    />
  );
}
