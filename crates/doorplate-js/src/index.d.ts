export type Source = ArrayBuffer | ArrayBufferView | WebAssembly.Module | URL | string | Response | Promise<Response>;

/** A component's range in the text it indexes, in UTF-16 units: `text.slice(start, end)` is the component. */
export interface Span {
  /** Component name, e.g. "StreetName", "Zip5". */
  component: string;
  /** For `parseFields`, the field the range indexes ("line1", "line2", "city", "state", "zip"); otherwise null. */
  field: "line1" | "line2" | "city" | "state" | "zip" | null;
  start: number;
  end: number;
}

/** The record `doorplate parse` prints, plus `spans`. Fields not listed here may be added in later versions. */
export interface ParsedRecord {
  input: string;
  components: Record<string, string>;
  warnings: string[];
  unparsed: string | null;
  key: string;
  key_unit: string;
  slug: string;
  usps: { line1: string | null; line2: string | null; last_line: string | null };
  reso: Record<string, string>;
  place: Record<string, string> | null;
  provenance: { library_version: string; custom_layer: LayerInfo | null };
  spans: Span[];
}

/** Which custom layer a parse used (`provenance.custom_layer`). */
export interface LayerInfo {
  name: string;
  version: string;
  /** 16 hex digits over the layer's files; it changes when any byte changes. */
  fingerprint: string;
}

/** The text of a layer's files. Only `layer` is required. */
export interface LayerFiles {
  /** `layer.toml`: `name`, `version`, optional `notes`. */
  layer: string;
  /** `aliases.toml`: spellings of the base tables and additions to the word lists. */
  aliases?: string | null;
  /** `overrides.toml`: state-scoped readings of a spelling. */
  overrides?: string | null;
  /** `places.tsv`: places (and their misspellings) to add. */
  places?: string | null;
  /** `zips.tsv`: ZIPs to add, each naming its place. */
  zips?: string | null;
}

/** A loaded custom layer, from `loadLayer`. Pass it to `parser({ customLayer })`. */
export interface CustomLayer extends LayerInfo {
  /** What the layer holds, as `{ what: count }` (what is empty is left out). */
  readonly counts: Readonly<Record<string, number>>;
}

/** What `parse` returns for input it cannot parse (an empty string). */
export interface ParseErrorRecord {
  input: string;
  error: string;
}

export type ParseResult = ParsedRecord | ParseErrorRecord;

export interface Fields {
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
}

export interface BatchResult {
  /** The columns of `doorplate parse-file` (street_number, ..., key, key_unit, slug, warnings, unparsed). */
  columns: string[];
  /** One array of strings per input row, in `columns` order; null for a row with no address text. */
  rows: (string[] | null)[];
}

/** Anything that is a whole number from 0 to 2^64 - 1: a safe-integer number, a bigint, or decimal text. */
export type Seed = number | bigint | string;

export interface AnonymizeOptions {
  /** Repeat the output (and match Python and the command line for the same seed). Leave out for a random one. */
  seed?: Seed | null;
}

/** An obfuscated text and whether the parser reads it like the original. */
export interface Anonymized {
  text: string;
  /** Same address type, warnings, kept words and shapes when parsed again. `false` is not an error. */
  faithful: boolean;
}

/** Shape-keeping obfuscation with one seed: the same value gets the same replacement every time. */
export interface Anonymizer {
  /** The seed in use; pass it back as `{ seed }` to repeat the output. */
  readonly seed: bigint;
  anonymize(text: string): Anonymized;
  anonymizeMany(texts: string[]): Anonymized[];
}

/** The kind of address, as Python's `address_type()`. */
export type AddressType = "street" | "po_box" | "rural_route" | "military" | "general_delivery" | "dual" | "unknown";

/** usaddress's type name, the second value of `tag()`. */
export type UsaddressType = "Street Address" | "PO Box" | "Ambiguous";

/** The parse methods, on the default parser and on one from `parser()`. */
export interface ParseMethods {
  parse(address: string): ParseResult;
  parseFields(fields: Fields): ParseResult;
  parseBatch(rows: string[], mode?: "line"): BatchResult;
  parseBatch(rows: (string | null)[][], mode: "fields"): BatchResult;
  /** Throws `ParseError` for input with no address text. */
  addressType(text: string): AddressType;
  /** The counterpart of `usaddress.tag()`: values keyed by usaddress label. Throws `ParseError` for empty input. */
  tag(text: string): [Record<string, string>, UsaddressType];
  /** The counterpart of `usaddress.parse()`: `label` is null for a token the parse left out. Throws `ParseError` for empty input. */
  parseTokens(text: string): [string, string | null][];
}

export interface ParserOptions {
  /** A USPS code or a state name: a lookup hint when the input names no state. It never fills `state`. */
  defaultState?: string | null;
  /** A layer from `loadLayer` on the same instance. */
  customLayer?: CustomLayer | null;
}

export interface Parser extends ParseMethods {
  readonly defaultState: string | null;
  readonly customLayer: CustomLayer | null;
  /** Release the parser. Using it afterwards throws; a second call does nothing. */
  free(): void;
}

export interface Doorplate extends ParseMethods {
  readonly version: string;
  /** A parser with settings. Throws `RangeError` for a `defaultState` that is not a US state, DC or territory. */
  parser(options?: ParserOptions): Parser;
  /** Load a custom layer from the text of its files. Throws `LayerError` listing every problem. */
  loadLayer(files: LayerFiles): CustomLayer;
  /** Obfuscation, not anonymity: read the output before you share it. */
  anonymizer(options?: AnonymizeOptions): Anonymizer;
  /** One text, the text only (like Python's `doorplate.anonymize()`). */
  anonymize(text: string, options?: AnonymizeOptions): string;
}

/** Input with no address text, from `tag`, `parseTokens` and `addressType`. */
export class ParseError extends Error {}

/** A layer that cannot be loaded, from `loadLayer`. The message lists every problem. */
export class LayerError extends Error {
  readonly problems: string[];
}

export function init(source?: Source): Promise<Doorplate>;
