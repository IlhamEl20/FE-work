import type { PublicShareData } from "./api/file-manager";
import { normalizePublicShare } from "./public-share-normalize";
import assert from "node:assert/strict";
import { test } from "node:test";

test("normalizes missing folder collections to empty arrays", () => {
  const input = {
    type: "folder",
    name: "Empty",
    owner: "owner",
    expires_at: null,
    requires_password: false,
    breadcrumb: [{ id: null, name: "Empty" }],
    pagination: { limit: 50, offset: 0, total: 0 },
  } as unknown as PublicShareData;

  const result = normalizePublicShare(input);
  assert.equal(result.type, "folder");
  if (result.type !== "folder") {
    return;
  }
  assert.deepEqual(result.folders, []);
  assert.deepEqual(result.files, []);
  assert.equal(result.breadcrumb?.length, 1);
});

test("leaves file shares unchanged", () => {
  const input = {
    type: "file",
    name: "photo.png",
    owner: "owner",
    expires_at: null,
    requires_password: false,
    download_url: "/download",
    size_bytes: 1,
    content_type: "image/png",
  } as PublicShareData;

  assert.deepEqual(normalizePublicShare(input), input);
});
