"use client";

import { ProgressButton } from "~/components/progress-button";
import { fetchWithProgress, saveBlob } from "~/lib/download";
import { zip } from "~/lib/zip";

/** Every photo in one .zip, with progress across all of them. */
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
            return {
              name: p.name,
              data: new Uint8Array(await blob.arrayBuffer()),
            };
          }),
        );
        saveBlob(zip(files), name);
      }}
    />
  );
}
