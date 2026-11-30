// The doorplate npm package in Node. Every address here is invented.
// From the repository root, after `npm run build:wasm` in crates/doorplate-js:
//   node examples/javascript/quickstart.mjs
// Installed from npm, change the import to: import { init } from "doorplate";
import { init } from "../../crates/doorplate-js/src/index.js";

const dp = await init(); // once; loads doorplate.wasm
console.log("parser version:", dp.version);

const r = dp.parse("123 N. Main St #4, springfield il 62704");
console.log("key:   ", r.key);
console.log("usps:  ", r.usps.line1, "|", r.usps.last_line);
console.log("warns: ", r.warnings.join(", ") || "(none)");
// Spans are UTF-16 ranges, so slicing the input returns each component's text.
for (const s of r.spans) console.log(`  ${s.component}: ${JSON.stringify(r.input.slice(s.start, s.end))}`);

const f = dp.parseFields({ line1: "PO Box 12", city: "Reno", state: "NV", zip: "89501" });
console.log("fields key:", f.key);

const batch = dp.parseBatch(["1 Main St, Reno NV 89501", "", "RR 2 Box 14, Ocala FL 34470"]);
const keyCol = batch.columns.indexOf("key");
batch.rows.forEach((row, i) => console.log(`row ${i}:`, row ? row[keyCol] : null));

// Obfuscate lines before sharing them: the same seed gives the same replacements (not anonymity).
const a = dp.anonymizer({ seed: 7 });
for (const { text, faithful } of a.anonymizeMany(["55 Bayview Dr, Tampa FL 33602", "77 Bayview Dr"]))
  console.log("anon:  ", text, faithful ? "(parses the same)" : "(parses differently)");

// usaddress-style views: tag() is [components, type], parseTokens() is [token, label] pairs.
const [components, type] = dp.tag("PO Box 12, Reno NV 89501");
console.log("tag:   ", type, JSON.stringify(components));
console.log("tokens:", JSON.stringify(dp.parseTokens("1 Main St")), dp.addressType("RR 2 Box 14"));

// A parser with a state hint, for a file where every row is in one state and some leave it out.
const fl = dp.parser({ defaultState: "FL" });
console.log("hint:  ", fl.parse("12 Oak Cr, Tampa").warnings.join(", "), "| no hint:", dp.parse("12 Oak Cr, Tampa").warnings.join(", "));
fl.free();
