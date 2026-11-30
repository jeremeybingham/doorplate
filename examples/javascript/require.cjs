// The doorplate npm package from CommonJS (`require`). Every address here is invented.
// From the repository root, after `npm run build:wasm` and `npm run build:cjs` in crates/doorplate-js:
//   node examples/javascript/require.cjs
// Installed from npm, change the require to: const { init, ParseError } = require("doorplate");
const { init, ParseError } = require("../../crates/doorplate-js/src/index.cjs");

init().then((dp) => {
  const r = dp.parse("77 Harbor View Rd Apt 2, Portland ME 04101");
  console.log("key:  ", r.key);
  console.log("usps: ", r.usps.line1, "|", r.usps.last_line);
  try {
    dp.tag("");
  } catch (e) {
    console.log("empty input throws ParseError:", e instanceof ParseError);
  }
});
