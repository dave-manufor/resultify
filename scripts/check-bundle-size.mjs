import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const buildDir = new URL("../build", import.meta.url).pathname;
const maxChunkBytes = Number(process.env.RESULTIFY_MAX_CHUNK_BYTES ?? 15_000);

const chunkFiles = readdirSync(buildDir).filter((file) => file.startsWith("chunk-") && file.endsWith(".mjs"));

if (chunkFiles.length === 0) {
  console.error("No ESM chunk files found in build/");
  process.exit(1);
}

let failed = false;

for (const file of chunkFiles) {
  const size = statSync(join(buildDir, file)).size;
  console.log(`${file}: ${size} bytes (max ${maxChunkBytes})`);
  if (size > maxChunkBytes) {
    failed = true;
  }
}

if (failed) {
  console.error("Bundle size check failed.");
  process.exit(1);
}

console.log("Bundle size check passed.");
