import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LayerError, ParseError, init } from "../src/index.js";

const fixtures = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));
const dp = await init();

test("every record equals the native `doorplate parse` record (spans aside)", () => {
  for (const { input, record } of fixtures.records) {
    const { spans, ...rest } = dp.parse(input);
    assert.ok(Array.isArray(spans), "spans present");
    assert.deepEqual(rest, record, `record for ${JSON.stringify(input.slice(0, 40))}`);
  }
});

test("spans slice the JS string, with emoji and combining marks", () => {
  for (const input of ["77 Emoji Rd 😀, Austin TX 78701", "12 Café Ünïcode St, Miami FL 33101", "12 Café St, Miami FL 33101"]) {
    const r = dp.parse(input);
    assert.ok(!("error" in r));
    const num = r.spans.find((s) => s.component === "StreetNumber");
    assert.equal(input.slice(num.start, num.end), r.components.street_number);
    const state = r.spans.find((s) => s.component === "State");
    assert.equal(input.slice(state.start, state.end).toUpperCase(), r.components.state);
    const zip = r.spans.find((s) => s.component === "Zip5");
    assert.equal(input.slice(zip.start, zip.end), r.components.zip5);
  }
});

test("an empty string is an error record, not a throw", () => {
  for (const text of fixtures.errors) {
    const r = dp.parse(text);
    assert.equal(typeof r.error, "string");
  }
});

test("parseFields agrees with the same address as one line on the key", () => {
  const a = dp.parseFields({ line1: "123 N Main St Apt 4", city: "Springfield", state: "IL", zip: "62704" });
  assert.equal(a.key, dp.parse("123 N Main St Apt 4, Springfield IL 62704").key);
});

test("parseBatch rows match parse, keys included, across chunk boundaries", () => {
  const rows = Array.from({ length: 25000 }, (_, i) => `${i + 1} Oak Ave, Austin TX 787${String(i % 100).padStart(2, "0")}`);
  rows[7] = "";
  const b = dp.parseBatch(rows);
  assert.equal(b.rows.length, rows.length);
  assert.equal(b.rows[7], null);
  const k = b.columns.indexOf("key");
  for (const i of [0, 9999, 10000, 24999]) assert.equal(b.rows[i][k], dp.parse(rows[i]).key);
  assert.deepEqual(dp.parseBatch([]).rows, []);
});

test("odd input does not break the instance", () => {
  for (const text of ["\ud800 lone surrogate", "NUL\u0000byte 1 Main St", "é".repeat(500000), "   "]) {
    dp.parse(text);
  }
  assert.equal(dp.parse("1 Main St, Reno NV 89501").components.state, "NV");
});

test("two instances in one process are independent; version matches package.json", async () => {
  const other = await init();
  assert.equal(other.parse("1 Main St, Reno NV 89501").key, dp.parse("1 Main St, Reno NV 89501").key);
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(dp.version, pkg.version);
});

test("init accepts bytes and a compiled module", async () => {
  const bytes = readFileSync(new URL("../doorplate.wasm", import.meta.url));
  const a = await init(bytes);
  const b = await init(await WebAssembly.compile(bytes));
  assert.equal(a.parse("1 Main St, Reno NV 89501").key, b.parse("1 Main St, Reno NV 89501").key);
});

test("anonymize matches `doorplate anonymize --seed N`, text and faithful, seeds above 2^53 included", () => {
  for (const { seed, rows } of fixtures.anonymize) {
    const a = dp.anonymizer({ seed: BigInt(seed) });
    assert.equal(a.seed, BigInt(seed));
    const many = a.anonymizeMany(rows.map((r) => r.input));
    rows.forEach((want, i) => {
      assert.deepEqual(many[i], { text: want.text, faithful: want.faithful }, `row ${i}, seed ${seed}`);
      assert.deepEqual(a.anonymize(want.input), many[i]);
      assert.equal(dp.anonymize(want.input, { seed }), want.text); // decimal text works too
    });
  }
});

test("anonymize: one seed gives one replacement per value, across calls and chunks", () => {
  const a = dp.anonymizer({ seed: 7 });
  const word = (t) => t.split(" ")[1];
  const many = a.anonymizeMany(Array.from({ length: 10005 }, (_, i) => `${i + 1} Bayview Dr`));
  assert.equal(many.length, 10005);
  assert.equal(word(many[0].text), word(many[10004].text));
  assert.equal(word(a.anonymize("9 Bayview Dr").text), word(many[0].text));
  assert.deepEqual(a.anonymizeMany([]), []);
  assert.equal(dp.anonymize("55 Bayview Dr", { seed: 7 }), dp.anonymizer({ seed: 7n }).anonymize("55 Bayview Dr").text);
});

test("anonymize: a random seed when none is given; bad seeds throw", () => {
  const a = dp.anonymizer();
  const b = dp.anonymizer({ seed: null });
  assert.equal(typeof a.seed, "bigint");
  assert.notEqual(a.seed, b.seed);
  assert.equal(dp.anonymizer({ seed: a.seed }).anonymize("55 Bayview Dr").text, a.anonymize("55 Bayview Dr").text);
  assert.equal(typeof dp.anonymize("55 Bayview Dr"), "string");
  for (const seed of [-1, 1.5, 2 ** 53, "12a", "", 1n << 64n, -1n, {}]) {
    assert.throws(() => dp.anonymizer({ seed }), RangeError, String(seed));
  }
});

test("tag, parseTokens and addressType match `doorplate parse --tag` and `--usaddress`", () => {
  for (const { input, tag, tokens } of fixtures.views) {
    const what = JSON.stringify(input.slice(0, 40));
    assert.deepEqual(dp.tag(input), [tag.tag, tag.usaddress_type], `tag for ${what}`);
    assert.deepEqual(dp.parseTokens(input), tokens.tags.map(([t, label]) => [t, label]), `tokens for ${what}`);
    assert.equal(dp.addressType(input), tag.address_type, `type for ${what}`);
  }
});

test("tag, parseTokens and addressType throw ParseError on input with no address text", () => {
  for (const text of fixtures.errors) {
    for (const fn of [dp.tag, dp.parseTokens, dp.addressType]) {
      assert.throws(() => fn(text), (e) => e instanceof ParseError && e.name === "ParseError");
    }
  }
});

test("parser({ defaultState }) matches `doorplate parse --default-state`", () => {
  for (const { default_state, rows } of fixtures.default_state) {
    const p = dp.parser({ defaultState: default_state });
    for (const { input, record, tag } of rows) {
      const { spans, ...rest } = p.parse(input);
      assert.deepEqual(rest, record, `${default_state}: ${input}`);
      assert.deepEqual(p.tag(input), [tag.tag, tag.usaddress_type]);
      assert.equal(p.addressType(input), tag.address_type);
      const batch = p.parseBatch([input]);
      assert.equal(batch.rows[0][batch.columns.indexOf("key")], record.key);
    }
    p.free();
  }
});

test("parsers are independent of the default one and of each other; free() is final", () => {
  const text = "12 Oak Cr, Tampa";
  const base = dp.parse(text);
  const fl = dp.parser({ defaultState: "FL" });
  const tx = dp.parser({ defaultState: "TX" });
  assert.equal(fl.defaultState, "FL");
  assert.equal(dp.parser().defaultState, null);
  assert.notDeepEqual(fl.parse(text), base);
  assert.deepEqual(dp.parse(text), base, "default parser unaffected after a parser call");
  const flKey = fl.parse(text).key;
  tx.parse(text);
  assert.equal(fl.parse(text).key, flKey);
  fl.free();
  fl.free();
  assert.throws(() => fl.parse(text), /freed/);
  assert.deepEqual(dp.parse(text), base);
  assert.equal(typeof tx.parse(text).key, "string");
  tx.free();
});

test("parser() refuses a bad defaultState at once", () => {
  for (const bad of ["ZZ", "Atlantis", 5]) {
    assert.throws(() => dp.parser({ defaultState: bad }), RangeError);
  }
});

test("loadLayer + parser({ customLayer }) match `doorplate parse --custom-layer` and `layer check`", () => {
  const { files, check, rows, with_default_state: ws } = fixtures.custom_layer;
  const layer = dp.loadLayer(files);
  const { counts, ...info } = layer;
  assert.deepEqual({ ...info, counts: { ...counts } }, check);
  assert.ok(Object.isFrozen(layer));
  const p = dp.parser({ customLayer: layer });
  assert.equal(p.customLayer, layer);
  for (const { input, record, tag } of rows) {
    const { spans, ...rest } = p.parse(input);
    assert.deepEqual(rest, record, input);
    assert.deepEqual(p.tag(input), [tag.tag, tag.usaddress_type]);
    const batch = p.parseBatch([input]);
    assert.equal(batch.rows[0][batch.columns.indexOf("key")], record.key);
    assert.equal(dp.parse(input).provenance.custom_layer, null, "the default parser has no layer");
  }
  const both = dp.parser({ defaultState: ws.default_state, customLayer: layer });
  const { spans, ...rest } = both.parse(ws.input);
  assert.deepEqual(rest, ws.record);
  both.free();
  p.free();
  // The same content again: an equal layer, usable the same way.
  const again = dp.loadLayer(files);
  assert.equal(again.fingerprint, layer.fingerprint);
  const q = dp.parser({ customLayer: again });
  assert.equal(q.parse(rows[0].input).key, rows[0].record.key);
  q.free();
});

test("loadLayer throws LayerError listing every problem; bad arguments are TypeErrors", () => {
  const bad = {
    layer: 'name = "county"\nversion = "7"\n',
    aliases: '[[suffix]]\nabbr = "TRL"\nspellings = ["ST"]\nevidence = "x"\n[[unit]]\nabbr = "NOPE"\nspellings = ["AA"]\nevidence = "x"\n',
  };
  assert.throws(
    () => dp.loadLayer(bad),
    (e) =>
      e instanceof LayerError &&
      e.name === "LayerError" &&
      e.message.startsWith("doorplate: the custom layer has 2 problems") &&
      e.problems.length === 2 &&
      e.message.includes("NOPE"),
  );
  assert.throws(() => dp.loadLayer({ layer: "not toml [" }), LayerError);
  for (const arg of [undefined, null, "text", {}, { layer: 5 }, { layer: "x", zips: 5 }]) {
    assert.throws(() => dp.loadLayer(arg), TypeError);
  }
  assert.throws(() => dp.parser({ customLayer: { name: "forged" } }), TypeError);
});

test("a layer from one instance is refused by another", async () => {
  const other = await init();
  const layer = other.loadLayer(fixtures.custom_layer.files);
  assert.throws(() => dp.parser({ customLayer: layer }), TypeError);
  assert.equal(other.parser({ customLayer: layer }).parse(fixtures.custom_layer.rows[0].input).key, fixtures.custom_layer.rows[0].record.key);
});
