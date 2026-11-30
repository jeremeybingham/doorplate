// Writes the CommonJS build (src/index.cjs, src/index.d.cts) from the ES module source (#886). No dependencies:
// a few exact text swaps, each counted, so a change to index.js that the swaps no longer cover fails here
// instead of shipping a broken build. Run by `npm test`, `npm run types` and `npm pack` (pretest, pretypes,
// prepack); the outputs are git-ignored.
//
//   export class X / export async function init  ->  plain declarations + module.exports at the end
//   import.meta.url                              ->  the file URL of index.cjs (from __filename)
//   import("node:...")                           ->  a promise of require("node:..."), so await and .catch still work
import { readFileSync, writeFileSync } from "node:fs";

const src = new URL("./src/", import.meta.url);
let js = readFileSync(new URL("index.js", src), "utf8");

function swap(pattern, replacement, expected) {
  const found = js.match(pattern)?.length ?? 0;
  if (found !== expected) {
    throw new Error(`build-cjs: expected ${expected} match(es) of ${pattern}, found ${found}; update build-cjs.mjs`);
  }
  js = js.replace(pattern, replacement);
}

const names = [...js.matchAll(/^export (?:async function|function|class|const|let) ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
swap(/^export (async function|function|class|const|let) /gm, "$1 ", names.length);
if (/^export\b|^import\b/m.test(js)) throw new Error("build-cjs: an import or export form the script does not handle");
swap(/import\.meta\.url/g, "moduleUrl", 2);
swap(/\bimport\(("node:[a-z/]+")\)/g, "Promise.resolve().then(() => require($1))", 2);

const header =
  "// Generated from index.js by build-cjs.mjs: do not edit. The CommonJS build of the package, for `require(\"doorplate\")`.\n" +
  '"use strict";\n' +
  'const moduleUrl = require("node:url").pathToFileURL(__filename).href;\n\n';
writeFileSync(new URL("index.cjs", src), header + js + `\nmodule.exports = { ${names.join(", ")} };\n`);

// The declarations hold only `export` forms, which a .d.cts reads as CommonJS named exports.
const dts = readFileSync(new URL("index.d.ts", src), "utf8");
writeFileSync(new URL("index.d.cts", src), "// Generated from index.d.ts by build-cjs.mjs: do not edit.\n" + dts);
console.error(`build-cjs: src/index.cjs (${names.join(", ")}) and src/index.d.cts written`);
