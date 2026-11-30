// Compiled by `npm run types`: `require("doorplate")` gets the declarations through the `require` condition
// (src/index.d.cts).
import doorplate = require("doorplate");

async function main(): Promise<void> {
  const dp: doorplate.Doorplate = await doorplate.init();
  const r: doorplate.ParseResult = dp.parse("123 N Main St, Austin TX 78701");
  const e: Error = new doorplate.ParseError("x");
  void [r, e];
}
void main;
