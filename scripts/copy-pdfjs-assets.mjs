import { cp, mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";

const projectRoot = path.resolve(import.meta.dirname, "..");
const sourceRoot = path.join(projectRoot, "node_modules", "pdfjs-dist");
const targetRoot = path.join(projectRoot, "public", "pdfjs");
const workerSource = path.join(sourceRoot, "build", "pdf.worker.min.mjs");

const requiredDirectories = ["cmaps", "standard_fonts", "wasm", "iccs", "image_decoders"];

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

if (!(await exists(workerSource))) {
  throw new Error(`PDF.js worker not found at ${workerSource}. Run npm install first.`);
}

await rm(targetRoot, { recursive: true, force: true });
await mkdir(targetRoot, { recursive: true });
await cp(workerSource, path.join(targetRoot, "pdf.worker.min.mjs"));

for (const directory of requiredDirectories) {
  const source = path.join(sourceRoot, directory);
  if (!(await exists(source))) {
    throw new Error(`PDF.js asset directory not found at ${source}.`);
  }
  await cp(source, path.join(targetRoot, directory), { recursive: true });
}

console.log(`Copied PDF.js assets to ${targetRoot}`);
