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

/** Thrown by `tag`, `parseTokens` and `addressType` for input with no address text (Python's `doorplate.ParseError`). */
export class ParseError extends Error {
  constructor(message) {
    super(message);
    this.name = "ParseError";
  }
}

/**
 * Thrown by `loadLayer` for a layer that cannot be loaded (Python's `doorplate.LayerError`). The message lists every
 * problem, as Python's does; `problems` holds them one per entry.
 */
export class LayerError extends Error {
  constructor(message, problems = []) {
    super(message);
    this.name = "LayerError";
    this.problems = problems;
  }
}

const LAYER_FILES = ["layer", "aliases", "overrides", "places", "zips"];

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
  // `generation` counts instances (a trap replaces the instance, and its parsers with it); `selected` is the
  // parser handle the instance uses for every call (0, the default parser, at start).
  let generation = 0;
  let selected = 0;

  // One call: copy the input in, run, copy the result out. Memory is read fresh after the call because the
  // buffer is replaced when the memory grows; the result buffer is reused by the next call, so it is
  // decoded before returning.
  function call(fn, text, handle = 0) {
    if (handle !== selected) {
      if (!wasm.parser_select(handle)) throw new Error("doorplate: this parser is no longer loaded");
      selected = handle;
    }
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
        WebAssembly.instantiate(module, {}).then((r) => {
          wasm = r.exports;
          generation += 1;
          selected = 0;
        });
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

  // Each loaded layer object to its file texts and its handle in the current instance (reloaded after a trap
  // replaces the instance). A WeakMap, so only objects from `loadLayer` are accepted as `customLayer`.
  const layers = new WeakMap();

  function loadInto(entry) {
    const r = call("layer_load", entry.text);
    if (r.error) throw new LayerError(`doorplate: ${r.error}`, r.problems ?? []);
    entry.handle = r.layer;
    entry.made = generation;
    return r;
  }

  /**
   * Load a custom layer from the text of its files: `{ layer, aliases, overrides, places, zips }` (`layer.toml`,
   * `aliases.toml`, `overrides.toml`, `places.tsv`, `zips.tsv`; only `layer` is required). Throws `LayerError`
   * listing every problem. Use it with `parser({ customLayer })`.
   */
  function loadLayer(files) {
    if (files === null || typeof files !== "object") throw new TypeError("doorplate: loadLayer takes { layer, aliases, ... }");
    const sources = {};
    for (const k of LAYER_FILES) {
      const v = files[k];
      if (v === undefined || v === null) continue;
      if (typeof v !== "string") throw new TypeError(`doorplate: loadLayer: \`${k}\` must be the text of the file`);
      sources[k] = v;
    }
    if (sources.layer === undefined) throw new TypeError("doorplate: loadLayer needs `layer`, the text of layer.toml");
    const entry = { text: JSON.stringify(sources), handle: 0, made: -1 };
    const r = loadInto(entry);
    const layer = Object.freeze({
      name: r.name,
      version: r.version,
      /** 16 hex digits over the layer's files; it changes when any byte changes. */
      fingerprint: r.fingerprint,
      /** What the layer holds, as `{ what: count }` (what is empty is left out). */
      counts: Object.freeze(r.counts),
    });
    layers.set(layer, entry);
    return layer;
  }

  function layerHandle(layer) {
    const entry = layers.get(layer);
    if (!entry) throw new TypeError("doorplate: customLayer must be a layer from this instance's loadLayer()");
    if (entry.made !== generation) loadInto(entry);
    return entry.handle;
  }

  // The usaddress-style views: `doorplate parse --tag` and `--usaddress` records. Unlike `parse`, they throw for
  // input with no address text, as the Python functions do.
  function view(fn, text, handle) {
    const r = call(fn, String(text), handle);
    if (r.error) throw new ParseError(`doorplate: ${r.error}`);
    return r;
  }

  // The parse methods, for the default parser (`handle()` is 0) or one made by `parser()`.
  function methods(handle) {
    return {
      /** Parse one address line. The record has `error` (and no `components`) when the input is empty. */
      parse: (address) => call("parse", String(address), handle()),
      /** Parse separate fields: `{ line1, line2, city, state, zip }`, any of them missing or null. */
      parseFields: (fields) => call("parse_fields", JSON.stringify(fields), handle()),
      /**
       * Parse many one-line addresses (`mode: "line"`, strings) or field rows (`mode: "fields"`, arrays
       * `[line1, line2, city, state, zip]`). Returns `{ columns, rows }`: the columns of `doorplate parse-file`,
       * one array of strings per row, `null` for a row with no address text.
       */
      parseBatch(rows, mode = "line") {
        const out = [];
        for (let i = 0; i < rows.length || i === 0; i += BATCH_CHUNK) {
          const r = call("parse_batch", JSON.stringify({ mode, rows: rows.slice(i, i + BATCH_CHUNK) }), handle());
          if (r.error) throw new Error(`doorplate: ${r.error}`);
          for (const row of r.rows) out.push(row);
        }
        return { columns, rows: out };
      },
      /** The kind of address: `street`, `po_box`, `rural_route`, `military`, `general_delivery`, `dual` or `unknown`. */
      addressType: (text) => view("tag", text, handle()).address_type,
      /** The counterpart of `usaddress.tag()`: `[components, type]`, components keyed by usaddress label. */
      tag(text) {
        const r = view("tag", text, handle());
        return [r.tag, r.usaddress_type];
      },
      /** The counterpart of `usaddress.parse()`: `[token, label]` pairs, `label` null for a token the parse left out. */
      parseTokens: (text) => view("parse_tokens", text, handle()).tags.map(([token, label]) => [token, label]),
    };
  }

  /**
   * A parser with settings: `{ defaultState, customLayer }`. `defaultState` is a USPS code or a state name used as a
   * lookup hint when the input names no state (it never fills `state`); `customLayer` is a layer from `loadLayer`.
   * It has the same parse methods as the default one. Throws a `RangeError` for a `defaultState` that is not a US
   * state, DC or territory. Call `free()` when done with it.
   */
  function parser(options = {}) {
    const opts = {};
    if (options.defaultState !== undefined && options.defaultState !== null) {
      opts.default_state = String(options.defaultState);
    }
    const customLayer = options.customLayer ?? null;
    if (customLayer !== null && !layers.has(customLayer)) {
      throw new TypeError("doorplate: customLayer must be a layer from this instance's loadLayer()");
    }
    let handle = 0;
    let made = -1; // the instance generation the handle belongs to
    let freed = false;
    function current() {
      if (freed) throw new Error("doorplate: this parser was freed");
      if (made !== generation) {
        const text = JSON.stringify(customLayer === null ? opts : { ...opts, custom_layer: layerHandle(customLayer) });
        const r = call("parser_new", text);
        if (r.error) throw new RangeError(`doorplate: ${r.error}`);
        handle = r.handle;
        made = generation;
      }
      return handle;
    }
    current();
    return {
      ...methods(current),
      /** The `defaultState` option as given, or null. */
      defaultState: opts.default_state ?? null,
      /** The `customLayer` option as given, or null. */
      customLayer,
      /** Release the parser inside the WebAssembly instance. Using it afterwards throws; a second `free()` does nothing. */
      free() {
        if (freed) return;
        freed = true;
        if (made === generation) {
          wasm.parser_free(handle);
          if (selected === handle) selected = 0;
        }
      },
    };
  }

  return {
    /** The parser's version, e.g. "0.7.3". */
    version: call("parse", "1 A St, Reno NV 89501").provenance.library_version,
    ...methods(() => 0),
    parser,
    loadLayer,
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
