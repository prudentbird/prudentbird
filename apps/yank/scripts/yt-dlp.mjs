import { createHash } from "node:crypto";
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync } from "fflate";

const VERSION = "2026.12.06";

const BUILDS = {
  "linux-x64": {
    zip: "yt-dlp_linux.zip",
    bin: "yt-dlp_linux",
    sha256: "a8ecb0d968723bfadfe7df1f68153ac9e95f61beec5382b0f5059081b66969f3",
  },
  "linux-arm64": {
    zip: "yt-dlp_linux_aarch64.zip",
    bin: "yt-dlp_linux_aarch64",
    sha256: "8e6009b3e511786531c1a34d33f8d6e0b77ac2821a2d345a5052010e6de1d71b",
  },
  "darwin-x64": {
    zip: "yt-dlp_macos.zip",
    bin: "yt-dlp_macos",
    sha256: "c3cbf6c48e3bfcee55a645b4d801b3840641ba49e1223afc2c2db42e7d91f58a",
  },
  "darwin-arm64": {
    zip: "yt-dlp_macos.zip",
    bin: "yt-dlp_macos",
    sha256: "c3cbf6c48e3bfcee55a645b4d801b3840641ba49e1223afc2c2db42e7d91f58a",
  },
};

const root = join(dirname(fileURLToPath(import.meta.url)), "..", ".yt-dlp");
const build = BUILDS[`${process.platform}-${process.arch}`];
if (!build) {
  console.error(`[yt-dlp] no build for ${process.platform}-${process.arch}`);
  process.exit(1);
}

const stamp = join(root, "VERSION");
const want = `${VERSION} ${build.zip} ${build.sha256}`;
if ((await readFile(stamp, "utf8").catch(() => "")) === want) process.exit(0);

async function download() {
  if (process.env.YT_DLP_ZIP)
    return new Uint8Array(await readFile(process.env.YT_DLP_ZIP));
  const url = `https://github.com/yt-dlp/yt-dlp/releases/download/${VERSION}/${build.zip}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`[yt-dlp] ${url} responded ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

const zip = await download();
const sum = createHash("sha256").update(zip).digest("hex");
if (sum !== build.sha256)
  throw new Error(`[yt-dlp] checksum mismatch for ${build.zip}: ${sum}`);

await rm(root, { recursive: true, force: true });
for (const [path, data] of Object.entries(unzipSync(zip))) {
  if (path.endsWith("/")) continue;
  const out = join(root, path);
  if (!out.startsWith(root + "/")) throw new Error(`[yt-dlp] bad path ${path}`);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, data);
}
await chmod(join(root, build.bin), 0o755);
await writeFile(join(root, "BIN"), build.bin);
await writeFile(stamp, want);
console.log(`[yt-dlp] installed ${VERSION} (${build.zip})`);
