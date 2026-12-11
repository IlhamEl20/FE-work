import { fileExtension, fileKindFromName, formatTransferRate } from "./data";
import assert from "node:assert/strict";
import { test } from "node:test";

test("classifies common file types for card visuals", () => {
  const cases = {
    "photo.PNG": "image",
    "brief.pdf": "pdf",
    "deck.pptx": "presentation",
    "notes.docx": "word",
    "budget.xlsx": "spreadsheet",
    "backup.zip": "archive",
    "voice.mp3": "audio",
    "clip.mp4": "video",
    "readme.md": "text",
    "blob.bin": "other",
  } as const;

  for (const [name, expected] of Object.entries(cases)) {
    assert.equal(fileKindFromName(name), expected, name);
  }
});

test("returns an uppercase extension for badges", () => {
  assert.equal(fileExtension("report.final.PDF"), "PDF");
  assert.equal(fileExtension("archive.tar.gz"), "GZ");
  assert.equal(fileExtension("README"), "");
});

test("formats upload speed", () => {
  assert.equal(formatTransferRate(0), "0 B/s");
  assert.equal(formatTransferRate(1536), "1.5 KB/s");
  assert.equal(formatTransferRate(2.5 * 1024 * 1024), "2.5 MB/s");
  assert.equal(formatTransferRate(-10), "0 B/s");
});
