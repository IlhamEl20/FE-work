import { renderTemplate, templatePlaceholders } from "./render-template";
import assert from "node:assert/strict";
import { test } from "node:test";

test("extracts unique placeholders in order", () => {
  assert.deepEqual(templatePlaceholders("Halo {{ name }}, kode {{code}} dan {{ name }}"), ["name", "code"]);
});

test("renders values and leaves missing placeholders visible", () => {
  assert.equal(renderTemplate("Halo {{name}}, total {{total}}", { name: "Budi", total: 3 }), "Halo Budi, total 3");
  assert.equal(renderTemplate("Halo {{name}}", {}), "Halo {{name}}");
});
