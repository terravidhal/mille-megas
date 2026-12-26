#!/usr/bin/env node
// Downloads the pinned, LGPL-only FFmpeg WebAssembly core served by the site.
//
// Source: https://github.com/Eden-Gomez/ffmpeg-wasm-lgpl (commit below).
// The core is FFmpeg 5.1.10 built without --enable-gpl or --enable-nonfree.
// Its own files are MIT; the compiled core is LGPL-2.1-or-later. Licence texts
// are stored next to the binary under public/ffmpeg/licenses/.
//
// Run with: node scripts/fetch-ffmpeg-lgpl.mjs

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const COMMIT = "b9efa295aaa90f8c1f84b4607fc9245f3e815fee";
const RAW = `https://raw.githubusercontent.com/Eden-Gomez/ffmpeg-wasm-lgpl/${COMMIT}`;
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, "public", "ffmpeg");
const LICENSES = join(OUT, "licenses");

const BINARIES = [
  {
    url: `${RAW}/dist/ffmpeg-core.js`,
    path: join(OUT, "ffmpeg-core.js"),
    sha256: "4891ad3bd2fcc2dcfb4761098ccc22d9495fe1257792ce464d764f53b0c80ce1",
  },
  {
    url: `${RAW}/dist/ffmpeg-core.wasm`,
    path: join(OUT, "ffmpeg-core.wasm"),
    sha256: "bd3acf50db5ac01c00a839888a081a09e5ff6b3467549d27b6a291e0a9e7e0c2",
  },
];

const DOCUMENTS = [
  { url: `${RAW}/COPYING.LGPLv2.1`, name: "COPYING.LGPLv2.1" },
  { url: `${RAW}/COPYING.LAME`, name: "COPYING.LAME" },
  { url: `${RAW}/COPYING.libvorbis`, name: "COPYING.libvorbis" },
  { url: `${RAW}/COPYING.libogg`, name: "COPYING.libogg" },
  { url: `${RAW}/LICENSE.zlib`, name: "LICENSE.zlib" },
  { url: `${RAW}/LICENSE.emscripten`, name: "LICENSE.emscripten" },
  { url: `${RAW}/dist/license.txt`, name: "license.txt" },
  { url: `${RAW}/dist/buildconf.txt`, name: "buildconf.txt" },
  { url: `${RAW}/dist/version.txt`, name: "version.txt" },
  { url: `${RAW}/dist/SHA256SUMS`, name: "SHA256SUMS" },
];

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url} -> HTTP ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

async function main() {
  await mkdir(LICENSES, { recursive: true });

  let bytes = 0;
  for (const file of BINARIES) {
    const data = await download(file.url);
    const hash = createHash("sha256").update(data).digest("hex");
    if (hash !== file.sha256) {
      throw new Error(
        `${file.url}: expected sha256 ${file.sha256}, got ${hash}`,
      );
    }
    await writeFile(file.path, data);
    bytes += data.byteLength;
    console.log(`${file.path} (${(data.byteLength / 1024 / 1024).toFixed(2)} MiB)`);
  }

  for (const doc of DOCUMENTS) {
    const data = await download(doc.url);
    await writeFile(join(LICENSES, doc.name), data);
  }

  console.log(
    `FFmpeg core ${COMMIT}: ${(bytes / 1024 / 1024).toFixed(2)} MiB of binaries.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
