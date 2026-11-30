# Using doorplate from JavaScript

The `doorplate` npm package is the Rust parser compiled to WebAssembly (`crates/doorplate-wasm`, the same file
the [live demo](https://jeremeybingham.github.io/doorplate/demo/) runs) with a small loader around it
(`crates/doorplate-js`). It is on npm as [`doorplate`](https://www.npmjs.com/package/doorplate).

## Install and use

```sh
npm install doorplate
```

Node 18 or newer; ES modules only (`import`, not `require`, although Node 22 can `require()` an ES module). Nothing
else is installed: the package has no dependencies and no install scripts.

## Build from the repository

```sh
cd crates/doorplate-js
npm install          # the one dev dependency is TypeScript, for the type check
npm run build:wasm   # cargo build -p doorplate-wasm ... and copy the .wasm next to the package
npm test             # node --test, TypeScript check with `npm run types`
```

```js
import { init } from "doorplate";
const dp = await init();                       // once
const r = dp.parse("123 N Main St Apt 4, Springfield IL 62704");
const [components, type] = dp.tag("PO Box 12, Reno NV 89501");  // usaddress.tag
const fl = dp.parser({ defaultState: "FL" });   // a hint for inputs with no state
fl.parse("12 Oak Cr, Tampa").key;
fl.free();
```

- `parse(text)` returns the record `doorplate parse` prints (components, `warnings`, `key`, `usps`, `reso`,
  `place`, `provenance`) plus `spans`, the range of each component in UTF-16 units, so `text.slice(start, end)`
  works in JavaScript. An empty string returns `{ input, error }` rather than throwing.
- `parseFields({ line1, line2, city, state, zip })` is `Parser::parse_fields`; spans say which field they index.
- `parseBatch(rows, mode)` takes one-line strings (`"line"`) or `[line1, line2, city, state, zip]` arrays
  (`"fields"`) and returns `{ columns, rows }`, the columns of `doorplate parse-file`; a row with no address text
  is `null`. Large inputs are split into 10,000-row calls inside the package (one 100,000-row call is several
  times slower per row).
- `anonymizer({ seed })` and `anonymize(text, { seed })` are the Python `Anonymizer` and `anonymize`: the same
  replacements as `doorplate anonymize --seed N` for the same seed. `anonymizer()` returns `{ seed, anonymize(text),
  anonymizeMany(texts) }`, each result `{ text, faithful }`; `seed` is a bigint, and a seed above 2^53 is passed as a
  bigint or a decimal string. Without a seed it is random (Web Crypto). Obfuscation, not anonymity:
  [anonymizing.md](anonymizing.md).
- `addressType(text)`, `tag(text)` and `parseTokens(text)` are the Python `address_type`, `tag` and
  `parse_tokens`: the kind of address (`street`, `po_box`, `rural_route`, `military`, `general_delivery`, `dual`,
  `unknown`), usaddress's `[components, type]` and its `[token, label][]` (`label` is `null` for a token the parse
  left out). They are `doorplate parse --tag` and `--usaddress` (see [usaddress-compat.md](usaddress-compat.md)).
  Unlike `parse`, they throw `ParseError` (exported) on input with no address text.
- `parser({ defaultState })` is a parser with settings, the Python `Parser(default_state=...)`: `defaultState` is a
  USPS code or a state name used as a lookup hint when the input names no state (it never fills `state`); anything
  else throws a `RangeError`. The parser has every method above except the anonymizer, plus `defaultState` and
  `free()`. A parser holds tables in the wasm memory until `free()`; using it after that throws. The top-level
  methods are the default parser, which needs no freeing.
- `version` is the parser's version.

## Custom layers

A [custom layer](custom-layers.md) works as it does in Python, from the text of its files:

```js
import { readFileSync } from "node:fs";
const dir = "examples/layers/riverbend-demo";
const read = (f) => readFileSync(`${dir}/${f}`, "utf8");
const layer = dp.loadLayer({ layer: read("layer.toml"), aliases: read("aliases.toml"),
                             places: read("places.tsv"), zips: read("zips.tsv") });
layer.fingerprint;                               // "ae19ce146a5fcf10", the same as `doorplate layer check`
const rb = dp.parser({ customLayer: layer });    // may also take defaultState
rb.parse("120 Fern Hollow Trayl, Fern Holow, WA 98991").key;  // "k6:S|120||FERN HOLLOW|TRL||WA|98991"
```

- `loadLayer({ layer, aliases, overrides, places, zips })` takes the files as strings (`layer` is required, the
  others are optional) and returns `{ name, version, fingerprint, counts }`, frozen. In a browser, read them with
  `fetch(url).then((r) => r.text())` or from a file input.
- A layer with problems throws `LayerError` (exported), whose message is the Python one and whose `problems` lists
  each one; a missing `layer` or a value that is not a string throws `TypeError`.
- The layer is used only by a parser made with `parser({ customLayer })`; the top-level methods never use it. Records
  from that parser have `provenance.custom_layer` set to `{ name, version, fingerprint }`.
- A loaded layer stays in the wasm memory until the page or process ends; loading the same text again reuses it.
  Two loads of the same text give two objects with the same `fingerprint`. A layer belongs to the `init()` that
  loaded it.

## Loading the wasm

`init()` reads the packaged `doorplate.wasm`: with `fs` in Node, and through `fetch(new URL("../doorplate.wasm",
import.meta.url))` in a browser or bundler (checked with Vite). Pass your own source for anything else:
`init(bytes)`, `init(webAssemblyModule)`, `init(url)` or `init(fetch(url))`.

## Size, speed, privacy

2.1 MB packed, 5.9 MB unpacked, 1.6 MB brotli; init about 22 ms; one `parse` about 53 µs, `parseBatch` about
23 µs a row (Node 20, 2026-11-24, `docs/speed-and-size.md` has the native figures). Nothing is uploaded and the
package loads no third-party script; its only network use is fetching its own `.wasm` in a browser.

## Not in this package yet

A CommonJS build and a recipe for edge runtimes. They are planned in #886. The release is `release-npm.yml` (trusted publishing, provenance), run by a `v*` tag with the other two release workflows.
