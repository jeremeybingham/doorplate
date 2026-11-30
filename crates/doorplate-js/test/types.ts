// Compiled by `npm run types` (tsc --noEmit): the declared types must accept normal use of the package.
import { init, LayerError, ParseError, type AddressType, type CustomLayer, type ParseResult, type Parser } from "../src/index.js";

const dp = await init();
const r: ParseResult = dp.parse("123 N Main St, Austin TX 78701");
if (!("error" in r)) {
  const key: string = r.key;
  const first = r.spans[0];
  const text: string = r.input.slice(first.start, first.end);
  void [key, text];
}
const b = dp.parseBatch(["1 Main St, Reno NV 89501"]);
const rows: (string[] | null)[] = b.rows;
dp.parseBatch([["1 Main St", null, "Reno", "NV", "89501"]], "fields");
dp.parseFields({ line1: "1 Main St", zip: "89501" });
void rows;
const an = dp.anonymizer({ seed: 7 });
const big: bigint = an.seed;
const one: { text: string; faithful: boolean } = an.anonymize("55 Bayview Dr");
const many = an.anonymizeMany(["55 Bayview Dr"]);
const t: string = dp.anonymize("55 Bayview Dr", { seed: 18446744073709551615n });
dp.anonymize("55 Bayview Dr");
void [big, one, many, t];
const kind: AddressType = dp.addressType("PO Box 12, Reno NV 89501");
const [parts, kindName] = dp.tag("1 Main St, Reno NV 89501");
const street: string | undefined = parts.StreetName;
const tokens: [string, string | null][] = dp.parseTokens("1 Main St");
const fl: Parser = dp.parser({ defaultState: "FL" });
const st: string | null = fl.defaultState;
fl.parse("12 Oak Cr, Tampa");
fl.tag("12 Oak Cr, Tampa");
fl.free();
const isParseError: boolean = new ParseError("x") instanceof Error;
void [kind, kindName, street, tokens, st, isParseError];
const layer: CustomLayer = dp.loadLayer({ layer: 'name = "x"\nversion = "1"\n', aliases: null });
const county: Parser = dp.parser({ defaultState: "FL", customLayer: layer });
const used = county.parse("1 Main St");
if (!("error" in used)) void used.provenance.custom_layer?.fingerprint;
const problems: string[] = new LayerError("x").problems;
void [layer.counts, county.customLayer, problems];
