// A custom layer in the doorplate npm package: the demo layer for the invented Riverbend County.
// From the repository root, after `npm run build:wasm` in crates/doorplate-js:
//   node examples/javascript/custom_layer.mjs
// Installed from npm, change the import to: import { init, LayerError } from "doorplate";
import { readFileSync } from "node:fs";
import { init, LayerError } from "../../crates/doorplate-js/src/index.js";

const dp = await init();

// loadLayer takes the text of each file; only `layer` is required. In a browser, fetch the files instead.
const dir = new URL("../layers/riverbend-demo/", import.meta.url);
const read = (name) => readFileSync(new URL(name, dir), "utf8");
const layer = dp.loadLayer({
  layer: read("layer.toml"),
  aliases: read("aliases.toml"),
  places: read("places.tsv"),
  zips: read("zips.tsv"),
});
console.log(`layer ${layer.name} ${layer.version} (fingerprint ${layer.fingerprint})`, layer.counts);

// Only a parser made with the layer uses it; the top-level methods never do.
const rb = dp.parser({ customLayer: layer });
const text = "120 Fern Hollow Trayl, Fern Holow, WA 98991";
console.log("without:", dp.parse(text).key);
const r = rb.parse(text);
console.log("with:   ", r.key, "| place:", r.place?.name, r.place?.source);
console.log("provenance:", JSON.stringify(r.provenance.custom_layer)); // store the fingerprint with the keys
rb.free();

// A layer with problems throws LayerError, with every problem listed.
try {
  // STREET is already a shipped spelling of ST, and a layer only adds.
  const aliases = '[[suffix]]\nabbr = "ST"\nspellings = ["STREET"]\nevidence = "a mistake"\n';
  dp.loadLayer({ layer: 'name = "broken"\nversion = "1"\n', aliases });
} catch (e) {
  if (!(e instanceof LayerError)) throw e;
  console.log(`LayerError, ${e.problems.length} problem(s):`, e.problems[0]);
}
