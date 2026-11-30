// doorplate for JavaScript: the Rust parser compiled to WebAssembly (crates/doorplate-wasm), wrapped in a
// small loader. No dependencies, no network access besides loading doorplate.wasm itself.
//
//   import { init } from "doorplate";
//   const dp = await init();
//   dp.parse("123 N Main St Apt 4, Springfield IL 62704").key;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

// Rows per call to the wasm batch export. One call with 100,000 rows is several times slower per row than
// ten with 10,000 (one huge JSON string in and out), so `parseBatch` splits large inputs.
const BATCH_CHUNK = 10000;

const U64_MAX = (1n << 64n) - 1n;

// A seed as the decimal text of a whole number from 0 to 2^64 - 1 (the Rust `u64`), so a seed from Python or the
// command line gives the same output here. Numbers must be safe integers; larger seeds go as a bigint or a string.
function seedText(seed) {
  let n;
  if (typeof seed === "bigint") n = seed;
  else if (typeof seed === "number" && Number.isSafeInteger(seed)) n = BigInt(seed);
  else if (typeof seed === "string" && /^[0-9]+$/.test(seed)) n = BigInt(seed);
  if (n === undefined || n < 0n || n > U64_MAX) {
    throw new RangeError("doorplate: seed must be a whole number from 0 to 2^64 - 1 (a bigint or a string above 2^53)");
  }
  return n.toString();
}

async function readSource(source) {
  if (source === undefined) source = new URL("../doorplate.wasm", import.meta.url);
  source = await source;
  if (source instanceof WebAssembly.Module) return source;
  if (source instanceof URL || typeof source === "string") {
    const url = new URL(source, import.meta.url);
    if (url.protocol === "file:") {
      const { readFile } = await import("node:fs/promises");
      return WebAssembly.compile(await readFile(url));
    }
    source = await fetch(url);
  }
  if (typeof Response !== "undefined" && source instanceof Response) {
    if (!source.ok) throw new Error(`doorplate: could not load the wasm file (HTTP ${source.status})`);
    const type = source.headers.get("content-type") || "";
    if (type.startsWith("application/wasm") && WebAssembly.compileStreaming) {
      return WebAssembly.compileStreaming(source);
    }
    return WebAssembly.compile(await source.arrayBuffer());
  }
  return WebAssembly.compile(source); // ArrayBuffer or typed array
}

/**
 * Load the parser. Call once and keep the result.
 * `source` is optional: the packaged doorplate.wasm is loaded by default. It can also be the bytes, a
 * `WebAssembly.Module`, a URL, or a `Response` (or a promise of one), for runtimes that cannot read a
 * sibling file.
 */
export async function init(source) {
  const module = await readSource(source);
  // A random seed for `anonymize` when none is given (a wasm module has no randomness of its own). Node 18 has
  // Web Crypto only as `node:crypto`'s `webcrypto`.
  const crypto = globalThis.crypto ?? (await import("node:crypto").catch(() => null))?.webcrypto;
  function randomSeed() {
    if (!crypto?.getRandomValues) throw new Error("doorplate: no Web Crypto here to draw a seed; pass { seed }");
    return crypto.getRandomValues(new BigUint64Array(1))[0].toString();
  }
  let wasm = (await WebAssembly.instantiate(module, {})).exports;

  // One call: copy the input in, run, copy the result out. Memory is read fresh after the call because the
  // buffer is replaced when the memory grows; the result buffer is reused by the next call, so it is
  // decoded before returning.
  function call(fn, text) {
    const bytes = encoder.encode(text);
    const ptr = wasm.alloc(bytes.length);
    let out;
    try {
      new Uint8Array(wasm.memory.buffer, ptr, bytes.length).set(bytes);
      const n = wasm[fn](ptr, bytes.length);
      out = decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.result_ptr(), n));
    } catch (e) {
      if (e instanceof WebAssembly.RuntimeError) {
        // A trap leaves the instance unusable: start a fresh one and report.
        WebAssembly.instantiate(module, {}).then((r) => (wasm = r.exports));
        throw new Error("doorplate: the parser failed on this input (WebAssembly trap)", { cause: e });
      }
      throw e;
    } finally {
      try {
        wasm.dealloc(ptr, bytes.length);
      } catch {
        /* the instance is being replaced */
      }
    }
    return JSON.parse(out);
  }

  const columns = call("parse_batch", JSON.stringify({ mode: "line", rows: [] })).columns;

  // `seed` is decimal text spliced into the JSON as a number: JSON.stringify cannot write a u64.
  function anonymizeRows(seed, texts) {
    const out = [];
    for (let i = 0; i < texts.length; i += BATCH_CHUNK) {
      const rows = JSON.stringify(texts.slice(i, i + BATCH_CHUNK).map(String));
      const r = call("anonymize_batch", `{"seed":${seed},"rows":${rows}}`);
      if (r.error) throw new Error(`doorplate: ${r.error}`);
      for (const [text, faithful] of r.rows) out.push({ text, faithful });
    }
    return out;
  }

  function anonymizer(options = {}) {
    const seed = options.seed === undefined || options.seed === null ? randomSeed() : seedText(options.seed);
    return {
      seed: BigInt(seed),
      anonymize: (text) => anonymizeRows(seed, [text])[0],
      anonymizeMany: (texts) => anonymizeRows(seed, texts),
    };
  }

  return {
    /** The parser's version, e.g. "0.7.2". */
    version: call("parse", "1 A St, Reno NV 89501").provenance.library_version,
    /** Parse one address line. The record has `error` (and no `components`) when the input is empty. */
    parse: (address) => call("parse", String(address)),
    /** Parse separate fields: `{ line1, line2, city, state, zip }`, any of them missing or null. */
    parseFields: (fields) => call("parse_fields", JSON.stringify(fields)),
    /**
     * Parse many one-line addresses (`mode: "line"`, strings) or field rows (`mode: "fields"`, arrays
     * `[line1, line2, city, state, zip]`). Returns `{ columns, rows }`: the columns of `doorplate parse-file`,
     * one array of strings per row, `null` for a row with no address text.
     */
    parseBatch(rows, mode = "line") {
      const out = [];
      for (let i = 0; i < rows.length || i === 0; i += BATCH_CHUNK) {
        const r = call("parse_batch", JSON.stringify({ mode, rows: rows.slice(i, i + BATCH_CHUNK) }));
        if (r.error) throw new Error(`doorplate: ${r.error}`);
        for (const row of r.rows) out.push(row);
      }
      return { columns, rows: out };
    },
    /**
     * Obfuscate address-like text, keeping its shape (`Anonymizer` in Rust and Python): digits and unknown words
     * change; suffixes, directionals, unit words, states, the city and the first three ZIP digits stay. With
     * `{ seed }` the output repeats, and matches Python and `doorplate anonymize --seed` for the same seed; without
     * one a random seed is drawn. Obfuscation, not anonymity: read the output before you share it.
     */
    anonymizer,
    /** Obfuscate one text (see `anonymizer`) and return the text only, like Python's `doorplate.anonymize()`. */
    anonymize: (text, options) => anonymizer(options).anonymize(text).text,
  };
}
