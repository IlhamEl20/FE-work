import { parseRecipients } from "./parse-recipients";
import assert from "node:assert/strict";
import { test } from "node:test";

test("parses a simple list of phone numbers", () => {
  const result = parseRecipients("6281234567890\n081234567890");
  assert.equal(result.errors.length, 0);
  assert.equal(result.recipients.length, 2);
  assert.deepEqual(result.headers, ["phone"]);
  assert.equal(result.recipients[0].phone, "6281234567890");
});

test("parses CSV headers and variables", () => {
  const result = parseRecipients("phone,nama,kode\n6281234567890,Budi,ABC\n081234567890,Siti,DEF");
  assert.equal(result.errors.length, 0);
  assert.equal(result.recipients.length, 2);
  assert.deepEqual(result.recipients[0].variables, { nama: "Budi", kode: "ABC" });
});

test("supports quoted values and tabs", () => {
  const csv = 'phone,nama\n6281234567890,"Budi, S.Pd"';
  assert.equal(parseRecipients(csv).recipients[0].variables.nama, "Budi, S.Pd");

  const tsv = "phone\tnama\n6281234567890\tBudi";
  assert.equal(parseRecipients(tsv).recipients[0].variables.nama, "Budi");
});

test("strips a UTF-8 BOM from Excel CSV", () => {
  const result = parseRecipients("\uFEFFphone,nama\n6281234567890,Budi");
  assert.equal(result.errors.length, 0);
  assert.equal(result.recipients[0].variables.nama, "Budi");
});

test("reports missing phone and duplicates", () => {
  const result = parseRecipients("phone,nama\n,Budi\n6281234567890,Budi\n081234567890,Budi");
  assert.ok(result.errors.some((error) => error.toLowerCase().includes("phone")));
  assert.equal(result.duplicatePhones.length, 1);
});

test("requires a phone header when variables are present", () => {
  const result = parseRecipients("nama,kode\nBudi,ABC", ["nama", "kode"]);
  assert.ok(result.errors.some((error) => error.toLowerCase().includes("header")));
});
