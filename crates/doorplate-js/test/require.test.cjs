// The CommonJS build (#886): `require("doorplate")` resolves through the package's own `exports` (a self-reference,
// so the `require` condition is what is tested) and gives the same names and the same results as the ES module.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const cjs = require("doorplate");
const fixtures = JSON.parse(readFileSync(path.join(__dirname, "fixtures.json"), "utf8"));

test("require() loads the CommonJS file, not the ES module", () => {
  assert.equal(require.resolve("doorplate"), path.join(__dirname, "..", "src", "index.cjs"));
});

test("the CommonJS build exports the same names as the ES module", async () => {
  const esm = await import("doorplate");
  assert.deepEqual(Object.keys(cjs).sort(), Object.keys(esm).filter((k) => k !== "default").sort());
});

test("the CommonJS build parses like the native records", async () => {
  const dp = await cjs.init();
  for (const { input, record } of fixtures.records) {
    const { spans, ...rest } = dp.parse(input);
    assert.ok(Array.isArray(spans));
    assert.deepEqual(rest, record, `record for ${JSON.stringify(input.slice(0, 40))}`);
  }
});

test("the CommonJS build's error classes are its own", async () => {
  const dp = await cjs.init();
  assert.throws(() => dp.tag(""), cjs.ParseError);
  assert.throws(() => dp.loadLayer({ layer: "name = 1" }), cjs.LayerError);
});
