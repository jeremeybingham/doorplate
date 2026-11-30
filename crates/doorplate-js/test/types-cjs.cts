// Compiled by `npm run types`: `require("doorplate")` gets the declarations through the `require` condition
// (src/index.d.cts). Node 22 also runs this file as a test with type stripping, so it uses only erasable syntax
// (`import type`, annotations), not `import x = require(...)`.
import type * as Doorplate from "doorplate";

declare const require: (id: string) => unknown;
const doorplate = require("doorplate") as typeof Doorplate;

async function main(): Promise<void> {
  const dp: Doorplate.Doorplate = await doorplate.init();
  const r: Doorplate.ParseResult = dp.parse("123 N Main St, Austin TX 78701");
  const e: Error = new doorplate.ParseError("x");
  void [r, e];
}
void main;
