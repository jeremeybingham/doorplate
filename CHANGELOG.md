# Changelog

All notable changes are listed here, newest first. The project follows
[Semantic Versioning](https://semver.org/). The canonical key format has its own
version (currently `k6`), tracked separately in [`docs/key-format.md`](docs/key-format.md): a
change to what an input produces needs a new key version.

## [Unreleased]

## [0.7.3] - 2026-11-30

No parse output and no match key changed: `k6` keys are the same as in 0.7.2, 0.7.1 and 0.7.0. This release completes the JavaScript package (anonymizing, the Python-parity helpers, custom layers, a CommonJS build) and makes parsing about 1.9% faster.

### Added

- **A CommonJS build and edge-runtime recipes for the JavaScript package (#886).** `require("doorplate")` now works on Node 18 and newer: the package's `require` export condition loads `src/index.cjs` (types `src/index.d.cts`), which `build-cjs.mjs` writes from the ES module at `npm test`, `npm run types` and `npm pack` (no new dependency; not committed). `init()` stays async. New tests load the package by `require`, compare its exports with the ES module's and check its records against the native ones on the CI matrix (Node 18, 20, 22). `docs/javascript.md` adds recipes for Cloudflare Workers, Deno and Vercel Edge (not run in those runtimes) and drops "Not in this package yet". No Rust change.
- **Custom layers in the JavaScript package: `loadLayer()` and `parser({ customLayer })` (#886).** `loadLayer` takes the layer files as strings and calls `CustomLayer::from_sources`; a layer with problems throws `LayerError` with the Python message and a `problems` list. The wasm build turns on the `custom-layer` feature (new export `layer_load`, `parser_new` takes `custom_layer`): packed 2.02 MB to 2.13 MB, under the 2.5 MB budget. The fixtures add the demo layer's `doorplate parse --custom-layer` and `layer check` output. The `provenance.custom_layer` type in `index.d.ts` is now the `{ name, version, fingerprint }` object the records hold. No parse output or key change without a layer.

- **`anonymizer()` and `anonymize()` in the JavaScript package (#886).** The Python `Anonymizer` and `anonymize` over the wasm `anonymize_batch`: `{ text, faithful }` per value, the same output as `doorplate anonymize --seed N`, u64 seeds as a bigint or a decimal string, a random seed from Web Crypto when none is given. The parity fixtures (`tools/js_fixtures.py`) now hold anonymized rows for two seeds. No Rust change.

- **`addressType`, `tag`, `parseTokens` and `parser({ defaultState })` in the JavaScript package (#886).** The Python `address_type`, `tag` and `parse_tokens` (`ParseError` on empty input), and a parser with a state hint that has the same methods and a `free()`. New wasm exports `tag`, `parse_tokens`, `parser_new`, `parser_select` and `parser_free`; the existing exports are unchanged, so the demo works as before. The fixtures add `doorplate parse --tag`, `--usaddress` and `--default-state` output. No parse output or key change.

### Changed

- **Faster parsing, about 1.9% fewer instructions per parse** (callgrind, 20,000 parses, #875). The check that a lexicon spelling is already a key is inlined at each lookup, and the rewrite for one that is not is kept out of line. Keys, warnings and units are unchanged.

## [0.7.2] - 2026-11-24

No parse output and no match key changed: `k6` keys are the same as in 0.7.1 and 0.7.0.

### Added

- **A JavaScript package, `crates/doorplate-js` (#878).** The wasm build of the demo with an `init()` loader, `parse`, `parseFields` and `parseBatch`, TypeScript types, tests against the native `doorplate parse` (`tools/js_fixtures.py`) and a CI job on Node 18, 20 and 22. Packed 2.0 MB; no key or output change. On npm as `doorplate`; `.github/workflows/release-npm.yml` publishes from CI with provenance. Guide: `docs/javascript.md`.

- **libpostal in the geocode benchmark.** `benchmarks/accuracy.py --with-libpostal` scores doorplate, usaddress and libpostal (the Senzing build) on the common label set for each geocode split, now including `train80` and `train20_heldout`; `benchmarks/geocode_paper_compare.py --with-libpostal` adds a five-label table (street parts merged) for all three. No library change.

### Changed

- **Faster (0.7.0 to 0.7.2).** On one pinned CPU, 0.7.2 takes 5.27 µs per parse against 6.34 µs for 0.7.0 (16.9% less time) and 5.72 µs for 0.7.1 (7.9% less), and 37,945 instructions against 48,910 and 42,789 (22.4% and 11.3% fewer). `parse_many` into DataFrames and the suite's `speed` command gain similarly (`docs/speed-and-size.md`). Accuracy figures stay at 0.7.0; the 0.7.2 row of the showdown's releases appendix is speed only.

- **Slightly faster parsing, about 0.35% fewer instructions per parse** (callgrind, 20,000 parses). The place search builds each word's place key once for all the runs of words it tries, and `assemble` reuses the lookup of the state run that the address state already made. Keys, warnings and units are unchanged.

- **Faster parsing, about 10.6% fewer instructions per parse** (callgrind, 20,000 parses). The tokenizer works out whether a state or ZIP follows a glued city only when a glued word needs it. An exact suffix test runs before the known-word lookup for glued words. A first-word gate skips the attention-word search on most tokens. Plain words take a shortcut when building the place key. Keys, warnings and units are unchanged on the seven sources.

- **Faster parsing, about 0.46% fewer instructions per parse** (callgrind, 20,000 parses, #874). The tagger's place lookup for the city is reused by `place::resolve` when the assembled city is the same text, instead of being looked up again. Keys, warnings and units are unchanged.

- **Figures from the showdown's second pinned run** (2026-11-23, doorplate 0.7.1, the rebuilt libpostal): the summary, the README tables and the speed page now quote its speed and memory (doorplate about 117,000 strings per second in one process, 13 times usaddress and 7.5 times libpostal); the Parser Score (91.8) is unchanged. `docs/benchmarks.md` adds libpostal to the benchmark suite (common labels), the geocode splits and a five-label paper table; `docs/speed-and-size.md` adds libpostal to the suite's `speed` table.

## [0.7.1] - 2026-11-22

A speed release: no key change, no parse change, no new warning.

- **Keys and parsing are the same as 0.7.0.** Keys start `k6:` still; every speed change below was checked against the 0.7.0 build (the output hash of the suite inputs equal, and the seven-source key comparison with 0 changed keys, warnings or unit fields).
- **Faster.** About 10% less time per parse than 0.7.0 and about 5% less than 0.6.2 on the pinned `profile_loop` (5.76 µs, against 6.39 µs for 0.7.0 and 6.06 µs for 0.6.2, one alternating session on one machine; the 5.70 µs goal was missed by about 1%). The speed page, [`docs/speed-and-size.md`](docs/speed-and-size.md), is updated after the release.
- **New, optional.** The RESO 2.1 `StreetSuffix` word (`Street`) is an option; the default output is unchanged.

### Added

- **RESO 2.1 `StreetSuffix` word as an option** (#729). `to_reso(suffix_form="word")` (Python), `to_reso_with(SuffixForm::Word)` (Rust) and `doorplate parse --suffix-form word` (the `reso` object) write the 2.1 lookup value (`Street`) instead of the Pub 28 abbreviation (`ST`). The default is unchanged, and no key, parse or other output changes.

### Changed

- **Faster: the `units` scan is skipped when the end of the line rules out a unit** (#837). A line ending in a plain word that is not a designator, a cut-off designator, a level word or a spelled number, with no designator before it and no digit in the three tokens before it, no longer runs the unit rules. 962.5M to 932.0M instructions over 20,000 parses (−3.18%, callgrind). No output changes: the output hash of the 76,421 suite inputs is equal, and the seven-source key comparison found 0 changed keys, warnings or unit fields.
- **Faster: `match_special` is skipped on lines with no box word, and `campus_box` looks only four words in** (#838). The special-delivery forms (PO Box, general delivery, routes, military box, campus box) all need a special word, a Puerto Rico box word or a campus box code somewhere in the line, so the line-level `box_word` flag now gates them; the campus box code search stops at the fourth word, past which no match is possible. 931.96M to 902.37M instructions over 20,000 parses (−3.17%, callgrind). No output changes: the output hash of the 76,421 suite inputs is equal, and the seven-source key comparison found 0 changed keys, warnings or unit fields.
- **Faster: the tokenizer's working vectors and the cleaner's buffers are reused across parses** (#841). Each thread keeps the piece list and anchor-scan vectors of `tokenize` and the text and offset buffers of `clean`, so a parse allocates four fewer times: 24.0 to 20.0 allocations (2,345 to 1,283 bytes) per parse. 892.78M to 886.39M instructions over 20,000 parses (−0.72%, callgrind), well under the 2.5% the issue estimated. No output changes: the output hash of the 76,421 suite inputs is equal, and the seven-source key comparison found 0 changed keys, warnings or unit fields.
- **Faster: a token's text borrows the cleaned input when normalizing leaves it unchanged** (#841). `Token.text` is a `Cow`, owned only when a quote or a stray period is dropped or a token is joined, so a parse allocates seven fewer times: 20.6 to 13.6 allocations (1,307 to 1,273 bytes) per parse on the `natural` mix. 908.59M to 868.09M instructions over 20,000 parses (−4.46%, callgrind). No output changes: the seven-source key comparison found 0 changed keys, warnings or unit fields, and the city checks did not move.
- **Faster: the tokenizer's join passes run only when the line holds a character they need** (#842). `drop_unit_separators` needs a `-` or `/`; `join_unit_hyphen`, `join_zip_hyphen` and `dash_separator` need a `-`; `join_directional_comma` needs a comma, semicolon or `(`; `join_lost_fraction` checks the `1 2` shape before it parses the house number. 854.33M to 846.95M instructions over 20,000 parses (−0.86%, callgrind), under the 1.90% ceiling in the issue. No output changes: the output hash of the suite's 56,835 inputs in `doorplate.jsonl.gz` is equal, and the seven-source key comparison found 0 changed keys, warnings or unit fields; the city checks did not move.
- **Faster: the Puerto Rico check tests the state first and a ZIP's first digit before splitting it, and the city placeholder check tests the first letter before normalizing** (#843). `in_puerto_rico` runs about once per parse: a state of `PR` answers it, and a ZIP is split only when it starts with a digit that a Puerto Rico prefix starts with; `is_city_placeholder_text` reuses the first-letter reject (#703 G7) with a mask built from `[city_placeholder]`. 846.95M to 841.51M instructions over 20,000 parses (−0.64%, callgrind), under the 0.71% ceiling in the issue. No output changes: the output hash of the `natural` mix is equal, and the seven-source key comparison found 0 changed keys, warnings or unit fields; the city checks did not move.
- **Faster: the anchor scan skips the state lookup for pieces that start with a digit** (#839). No shipped state spelling starts with a digit, so only a custom layer can say yes. −0.28% instructions over 20,000 parses (callgrind). No output changes: suite hash equal, 0 changed keys over the seven sources.

## [0.7.0] - 2026-11-22

The first beta and the `k6` key release.

- **Beta.** From 0.7.0 the public API, the command-line options and the warning codes are stable: a name changes only after a deprecation announced one release ahead, and a new key version comes only in a minor release (0.8 and later), never in a patch ([`docs/api-surface.md`](docs/api-surface.md)).
- **Keys changed.** The match key is now `k6:` / `k6n:`, cut from the rules below (each marked `k6`) and frozen; the next key change is a `k7`. Stored `k5` keys do not match `k6` keys: store the key prefix with stored keys, and re-parse to re-key.
- **Breaking.** The state data structure is gone (#700): `state_data_version` is removed from `Diagnostics`, the Python `ParsedAddress`, `to_dict()` and the command-line JSON, and `Lexicons::has_state_data` is renamed `Lexicons::checks_zip_city`. Parse output and keys did not change with it.
- **Measured.** Every rule was measured row by row against the keys of the build before it merged. The release keys, compared with 0.6.2 on the seven private key sources (36.9 million rows), changed on about 48,000 rows, each shape traced to a rule below; the four small regressions the comparison found are #820 to #823, for 0.8.0.
- **Figures.** Parser Score 91.8 in the [parser showdown](https://github.com/jeremeybingham/address-parser-showdown), against 90.9 for 0.6.0 (the published 0.7.0 wheel scores the same as the scratch build of the release candidate that gave the first figure); [`docs/benchmarks.md`](docs/benchmarks.md). About 7% more time per parse than 0.6.2 (4.3% more instructions), the cost of the new rules; [`docs/speed-and-size.md`](docs/speed-and-size.md).

### Changed

- **Keys start `k6:` (and `k6n:`)**, no longer `k5:`: the key version of 0.7.0, with every rule marked `k6` below. Stored `k5` keys do not compare with `k6` keys; store the prefix and re-parse to re-key. The prefix is the only change to a key that no rule touched ([`docs/key-format.md`](docs/key-format.md)).
- **The state data structure is gone** (#700). **No key and no parse output changes** (the seven-source key comparison against the base: 0 changed keys; the generated place tables are byte for byte the same). Florida's rows are two hand-edited files beside the national list (`data/places/curated_places.tsv`, `curated_zips.tsv`, each row with its evidence); `SR` is a `[[highway.state]]` row in `data/special.toml`; `data/states/`, `state.toml`, `overrides.toml` and `docs/states/` are removed, and the docs are in [`docs/places.md`](docs/places.md) ("Curated rows"). `zip_city_mismatch` still fires only for Florida, now one line of data (`zip_city_check` in `places.toml`). **Removed:** `state_data_version` from `Diagnostics`, `ParsedAddress` in Python, `to_dict()` and the command-line JSON `provenance`; `Lexicons::state_data_version`. **Renamed:** `Lexicons::has_state_data` is `Lexicons::checks_zip_city`; the corpus file `fl-state.jsonl` is `florida.jsonl` (same ids), and the test that every state folder has a corpus file is gone.

#### Puerto Rico

- **Puerto Rico condominium and residencial building lines** (`k6`, #749): in Puerto Rico, after a project name that opens with `COND`, `CONDOMINIO`, `RES` or `RESIDENCIAL`, a building word (`TORRE`, `EDIF`, `EDIFICIO`) and its value read as the building unit `BLDG` and the apartment after it as the second unit: `COND VISTA REAL TORRE 2 APT 905` is street `COND VISTA REAL`, `BLDG 2`, `APT 905`; `EDIF 5 APT 12 RES LAS MARGARITAS` and the name on its own line above `TORRE 2 APT 905` read the same. Before, the building stayed in the street name with `possibly_truncated`, or the project name was left unparsed. `missing_street_number` stays when the text has no number (decision on #724). Outside Puerto Rico nothing changes. The unit-level key changes for these rows, and the property key where the building had been in the street name ([`docs/puerto-rico.md`](docs/puerto-rico.md)).
- **Puerto Rico Spanish box and route words** (`k6`, #748): in Puerto Rico, `APARTADO 825` reads as the PO Box `825`, `RUTA RURAL 3 BUZON 12000` as `RR 3 BOX 12000`, `RUTA ESTRELLA 1 BUZON 18` as `HC 1 BOX 18`, and `BUZON` or `BZN` is the box word after `RR` or `HC`. Before, no box or route was read: the text was the street name with `missing_street_number`. Outside Puerto Rico (state `PR` or a 006, 007 or 009 ZIP) nothing changes, so a street named `RUTA` is safe. The key changes for these rows ([`docs/puerto-rico.md`](docs/puerto-rico.md)).
- **Puerto Rico street-first and lettered house numbers** (`k6`, #319, #747): in Puerto Rico, `CALLE LUNA 123` and `AVE PONCE DE LEON 1500 APT 4` read the trailing number as the house number (before, the number stayed in the street name with `missing_street_number`); `A-17 CALLE AMAPOLA` and `A 12 CALLE LUNA` read `A17` and `A12`; `CALLE 19 BLQ 199 CASA 31` reads `199-31` on `CALLE 19` (the words `BLQ`, `BLOQUE`, `CASA`, `LOTE`, `NUM`, `NUMERO` and `#` are dropped). `CALLE 19` alone stays the street, and `CARR 2 KM 14` is unchanged. Rows outside Puerto Rico do not change. The key changes for these rows ([`docs/puerto-rico.md`](docs/puerto-rico.md)).
- **`PR` plus a route number outside Puerto Rico is a road, not the Puerto Rico highway** (`k6`, #314): `123 PR 462, AUSTIN, TX` reads street `PR 462` (a Texas private road); with state `PR` (or no state) it is still the highway `PR HIGHWAY 462`. The key changes for these rows.

#### PO Boxes and rural routes

- **A box or route word glued to its number is split, and `P O DRAWER` is a box** (`k6`, #304, #598): `POBOX481`, `P O BOX2284` and `RR#4 BOX219` read as the box (before: street name `POBOX481` with `missing_street_number`, or `BOX219` left in `unparsed_remainder`); `HCR75 BOX 12D` and `RR4 BOX 88` read as a highway contract and a rural route; `P O DRAWER C` reads as box `C`, and `123 MAIN ST P O DRAWER C` no longer puts `P O` in the street name. A route word is split only with a `BOX` after it; `BOXWOOD LN`, `12 BOX2 RD` and a bare `RR4` are unchanged. Corpus `gb-001` to `gb-012`. Measurement: see the pull request.
- **`STAR RT` with no route number reads as `STAR RTE`** (`k6`, follow-up to #538): `RT` is now an observed spelling of the suffix `ROUTE` (`suffixes.toml`), so `STAR RT BOX 71E1` and `123 STAR RT` key as street `STAR`, suffix `RTE`, like `STAR RTE` and `STAR ROUTE` (before: a street named `STAR RT`). Any street ending in `RT` takes the suffix. Corpus `cb-014`.
- **`STAR RT` is a highway contract route** (`k6`, #538): `STAR RT 2 BOX 45` reads as `HC 2 BOX 45` (before: street `STAR RT 2 BOX 45` with `missing_street_number`), as `STAR ROUTE` and `STAR RTE` already did. Data only (`special.toml`). **Street plus unit is the one reading for a road with no house number before `BOX`** (#538, extends #384): rural route and highway contract forms with no route number (`RR BOX 12`, `RFD BOX 12`, `HC BOX 12`, `HWY CONTRACT ROUTE BOX 12`, `STAR ROUTE BOX 12`, `STAR RT BOX 12`) and highways with their number but no house number (`HWY 12 BOX 5`, `STATE ROUTE 9 BOX 4`, `COUNTY ROAD 5 BOX 3`) are the road as the street and the box value a unit, with `missing_street_number`. Before they were mixed: `BOX 12` left in the street name, or `STAR ROUTE` split into street `STAR` and suffix `RTE`. The USPS and RESO lines of the rural route and highway contract cases now write `HC BOX 12`, not `HC # 12`, so they read back as they came (`# 12` reads as a route; `RR #2` and `HC #68` stay routes). Corpus `cb-017` to `cb-024`.
- A PO Box after a name, a building or a street with no house number (`Elm Plaza, PO Box 77, Tulsa, OK 74103`) is kept as the box, with `dual_address`, instead of being left in `unparsed_remainder` (#734).

#### Names and attention lines

- **A name line with no building word is the attention line** (#726): `12 OAK AVE` / `THE GARRETT` (a leading `THE`, up to eight words) and `WOOD MILL LOFTS` / `1200 5TH ST` (a numbered street named by an ordinal) no longer leave `unparsed_remainder`, or the name as the street with the numbered line read as a unit. Key-affecting (`k6`): 613 property keys changed in the seven sources (612 in ny-corps, 1 in nc-voter), almost all the name-as-street shape (before-keys with no street number).
- **A name before a PO Box is the attention line** (`k6`, #734, owner decision shared with #726): `ACME TRUSTEES, PO BOX 123, SPRINGFIELD, IL 62701` reads `ACME TRUSTEES` as the attention line and the address as a box, with no warning; before, the name was the street name with `dual_address` and `missing_street_number` (the key was already the box's). The name is two or more words with no digit, street suffix, unit, box or route word; `ELM PLAZA`, `OAK RD` and a single word (`BROADWAY`) stay an unnumbered street as before. **Key changes:** a bare `BOX 123` after such a name is now the PO Box (before: the name was the street and the box was left in `unparsed_remainder`), and a PO Box right after a single word (`BROADWAY, PO BOX 123`, line 1 `BROADWAY` over line 2 `PO BOX 123`) is kept instead of being left unparsed.
- **A spaced hyphen ends a name ahead of a street** (`k6`, #310): `ACME BAKERY - 100 ELM ST` and `ONE MARLOW PLAZA - 99 ELM AVE.` read the name as the attention line and the street from the house number; before, the name, the hyphen and the street were one street name with `missing_street_number` (a name ending in a building word such as `PLAZA` already read right). A hyphen inside a street name (`12 ELM-OAK RD`) is unchanged.

#### Words glued together

- **A direction letter glued to an ordinal or to `MAIN` is split** (`k6`, #764): `123 W5TH ST` reads as `W` `5TH` and `123 NMAIN ST` as `N` `MAIN` (before: street name `W5TH` / `NMAIN`, no direction, no warning). Only one of `N`, `S`, `E`, `W` before an ordinal or `MAIN` is split; `NORTHGATE`, `NELSON` and `NORTHMAIN` are unchanged. Corpus `gd-001` to `gd-006`. Measurement: see the pull request.
- **A unit word glued to one letter after a street suffix is split** (`k6`, #765): `123 MAIN ST APTB` reads as unit `APT B` (also `STEC`, `SUITEC`, `UNITA`, `RMB`, and `APTE 38` as unit `E 38`); before, the word was the attention line and the unit was lost, with no warning. `APTS` (apartments) and a word that is a place (`UNITY`, `STEM`) are left alone, as is a word right before a state or ZIP in a one-line row (`... ST UNITE IN 46613`), which may be the city. Corpus `gu-001` to `gu-009`. Measurement: see the pull request.
- **An ordinal glued to its street suffix is split after the ordinal** (`k6`, #762): `123 5THST` reads as `5TH` `ST` (also `1STAVE`, `22NDST`, `3RDRD`, `21STST`); before, street name `5 THST`, no suffix, no warning. Only when the number takes that ending, with three digits or fewer, and the rest is a street suffix; `1STATE ST` is unchanged. Corpus `go-001` to `go-007`. Measurement: see the pull request.
- **A long street suffix glued to the street name is split** (`k6`, #763): `123 OAKBLVD`, `123 MAPLEAVENUE`, `123 ELMDRIVE`, `123 MAINSTREET`, `123 CEDARPKWY` read the name and its suffix (`OAK` `BLVD`); before, one street name with no suffix and no warning. Only the endings `STREET`, `AVENUE`, `DRIVE`, `BLVD` and `PKWY`, on a word of three letters or more right after the house number (or a direction after it), and only when no street suffix follows it (`BRADSTREET RD` keeps its name); `LONGSTREET` is a surname and stays whole; names ending in `AVE`, `DR`, `LN`, `ST` or `RD` (`LINCOLN`, `FOREST`) are not touched. Corpus `gns-001` to `gns-010`. Measurement: see the pull request.

#### Units

- **A bare `PIER` at the end of a street name is part of the name** (`k6`, #327): `40 HARBOR FISH PIER` reads street `HARBOR FISH PIER` with no warning; before, street `HARBOR FISH`, unit type `PIER` and `missing_unit_number`. Only a `PIER` with nothing after it, in the street's own segment, with a name word (no digit) before it and no street suffix: `PIER 4`, `PIER # 4`, `MAIN ST PIER` and a `PIER` after a comma are unchanged. `Pier 4 Eighth St` (a pier number ahead of the street) is not changed here. Corpus `pr-001` to `pr-005`. Property key and unit-level key changed on 126 of 36.9M rows in the seven key-comparison sources (FMCSA 51, IRS 5, FCC 3, NY corps 3, Netsyms 1; NAD and NC voter 0), warnings changed on the same rows; city checks 0 gains and 0 regressions on four splits, `oneline_fl` unchanged, Netsyms sample `missing_unit_number` 84 to 83.
- **`PINE KEY DR` is a street and its suffix, not a unit** (`k6`, #803; corrects #272): the #272 rule also fired when the word before the designator was a suffix spelling that starts the street name (`PINE`), so `12 PINE KEY DR` read unit `KEY DR` and the key lost `KEY DR`; it now reads street `PINE KEY`, suffix `DR`. Corpus `uvs-017`, `uvs-018`.
- **A two-letter value after a unit designator is the unit even when it is a street-suffix code** (`k6`, #272): `66 ELM ST` / `SUITE LA` reads unit `STE LA`; before, `unparsed_remainder: SUITE LA` and no unit. Only the designators that always take a value (`SUITE`, `APT`, `STE`, `UNIT`), two letters that are not a directional, and a street suffix or a line break right before the designator (`100 UNIT LN` stays the street `UNIT LN`, `OAK KEY DR` the street `OAK KEY`); the street key does not change, the unit-level key does.
- **A designator before a suffixless street with a direction letter is the unit's type** (`k6`, #498, extends the `k5` rule): `500 APT S OLD` with `2 203` on line 2 reads street `S OLD`, unit `APT 2 203` (before: street name `APT S OLD`, no warning, wrong key). Only when a single direction letter and a name follow the designator, line 1 has no unit and line 2 is a bare unit value; `APT MAIN` with no direction letter is unchanged. Corpus `sdb-006` to `sdb-009`, `ubs-014` updated. Property key and unit-level key changed on 11 of 36.9M rows in the seven key-comparison sources (all Netsyms; 0 in the other six); 0 warning changes; 0 city changes in the four geocode splits.
- **A unit value of two parts is one unit** (`k6`, #294): after a designator that always takes a value, two single letters (`STE D E`, `APT K K`, `UNIT I J`) and a letter-digit value with a number (`STE A1 2`, `SUITE C3 1450`) were left in the street name, often with no warning; now they are the unit, the space kept in the value and in the unit-level key (`D E`). In the one-line form a comma segment of a number and a letter (`412 ELM RD, 1 D`) is the unit, as the field form already read it from line 2 (before: `unparsed_remainder`). The number-then-designator form (`17 APT`) and a designator with its value in the next segment (`STE, 120 241`) are not changed (#770). Corpus `utp-001` to `utp-005`.
- **Misspelled and odd unit designators after the street are read as units** (`k6`, #289, #375, #471): `SUT`, `STU`, `SIUTE`, `SUTE`, `SUTIE`, `SUIE`, `STES` (suite), `UNITE`, `ATP`, `APMT`, `APTR`, `APTL` (apartment), `SP` (space) and `MSC`; before, the word and the value stayed in the street name with no warning. They raise `non_standard_abbreviation`. Data only (`units.toml`).

#### House numbers

- **Two house numbers joined by `&` or `AND` are a range** (`k6`, #274): `3 & 5 E 41ST STREET` and `40 AND 42 W OAK ST` read house number `3-5` / `40-42` with `multiple_addresses`, as `3-5` does; before, the `&` and the second number were in the street name with no warning (`k5:S|3||%26 5 E 41ST|ST||NY|...`). Only two plain numbers in one segment with a street (a name or direction and a suffix) after them; `5 A & B ST`, `12 ARTS & CRAFTS LN`, `100 & 200` are unchanged. Corpus `amp-001` to `amp-005`. Property key and unit-level key changed on 372 of 36.9M rows in the seven key-comparison sources (ny-corps 106, fmcsa-census 49, netsyms 25, irs-eo-bmf 5, fcc-uls-amateur 1, nad 0, nc-voter-current 0); the same rows gained `multiple_addresses` (+25 on the Netsyms sample); 0 city changes in the four geocode splits; the one-line Florida city check is unchanged (94.7%).
- **One digit and four before a plain street name read the long number as the house number** (`k6`, #617, second of its four readings): `4 7983 ELM CT` had house number 4 and unit 7983; now the house number is 7983 and the unit is 4. An ordinal street, a road number (`4 7983 PRIVATE RD`) and two digits and four (`31 1208 BIRCH LN`) are unchanged.
- **Comma-joined numbers before a street keep the first as the house number** (`k6`, #617, first of its four readings): `1200,3400 S ELM AVE` had lost its house number (both numbers unparsed); now the first is the house number and the second stays unparsed with `multiple_addresses`, as `1309 1329 E VINE ST` does. A list of numbers with no street is unchanged.
- **A grid house number in two parts is one number** (`k6`, #311): `N45 W2210 OAK AVE` reads number `N45 W2210`, street `OAK` (before: number `N45`, street `W2210 OAK`, no warning), and the key writes it as `N45W2210`, as for `N165 W2123`, which also loses its space in the key. A compass letter and digits, twice, before the name; one part alone is unchanged.

#### Dashes and slashes after the street

- **A name, a unit letter or other text after a spaced hyphen or slash that follows a street suffix leaves the street** (`k6`, #341; extends #308): `9 PINECREST RD - OAK TWP` and `12 OAK AVE - QUILLBERRY` read the suffix as the suffix and the tail as the attention line (before, street `PINECREST RD - OAK TWP`); `12 OAK AVE - B` and `/ B 12` read unit `B` and `B 12`; text that is neither (`- SHOP 9`, `- S/SH`) goes to `unparsed_remainder`. A hyphen with no spaces inside a name is unchanged.
- **A floor after a slash, or a level word after a dash or slash, keeps the street's suffix** (`k6`, #796; extends #308): `12 OAK AVE / 5TH FL` and `12 OAK AVE / FIFTH FL` read street `OAK`, suffix `AVE`, floor 5 (before, street `OAK AVE /`, no suffix); `14 ELM ST - GROUND FLOOR` and `14 ELM ST / GROUND FLOOR` read the unit `GROUND`, as `GROUND FLOOR` already did without a separator (before, street `ELM ST - GROUND`, floor with `missing_unit_number`). The word before the floor designator (`FL`, `FLOOR`) is an ordinal, a spelled ordinal, `GROUND` and the other level words, `UPPER` or `LOWER`. A bare `FL` after a word is a floor only when another comma segment follows it (otherwise it may be the state); after an ordinal it always is. Not handled: `TOP` and `MAIN` before a floor (`OAK AVE / TOP FLOOR`): they are not read as a floor without a separator either, so the street keeps the separator as before. 2,530 property-level and 2,531 unit-level keys change in 36,920,703 rows of seven sources (NY corporations 2,512 and 2,513, IRS 11 and 11, FMCSA 6 and 6, amateur radio 1 and 1; NC voter, Netsyms and NAD 0).
- A spaced dash between a building name, the street and the city (`Tower - 12 Oak Avenue - Tulsa, OK 74103`) is read as a comma when a state and ZIP follow, so the city no longer starts with `-` (#736).

#### City, state and ZIP

- **A place in parentheses glued to the street is the city when the row has none** (#741): `7 OAK AVE(SPRINGFIELD)` with city `Not stated` reads city `SPRINGFIELD` and `city_from_parentheses`; before, `(SPRINGFIELD)` in `unparsed_remainder` and `missing_city`. The key does not change. Only pre-split fields and only a name (no digit, unit, box, floor, building or remark word, not `City`).
- **A New York City place name followed by a repeated `NEW YORK` or `NY` keeps the place as the city** (`k6`, #553): `100 EXAMPLE AVE, BRONX, NEW YORK, NY 10451` reads city `BRONX` (before: city `NEW YORK` with `BRONX` unparsed), `BRONX NEW YORK NY` and `MURRAY HILL NY NY` read `BRONX` and `MURRAY HILL` (before: the repeat stayed in the city), also in a city field. Only in New York State with a New York City ZIP prefix. Without commas the city words no longer end up in the street name, so 16 of 41 million keys change (0.00004%). 46 Manhattan and Brooklyn neighborhoods are added to the curated places (`curated_places.tsv`).
- **A unit or a box in the city field is read as the unit** (`k6`, #244): `88 FERN ST` with city `APT C` reads unit `APT C`, no city and `missing_city`; before, city `APT C` with no warning. Only pre-split fields, a city that is a designator and one value, and an empty line 2; `FORT 4`, `Unit 8 Marlow` (a unit glued before the city, left for a later rule) and a row with a line 2 are unchanged. Corpus `uc-001` to `uc-005`. Over the seven key-comparison sources (36.9M rows) the property key changed on 4 rows (all NY corps `dos_process`), the unit-level key on 140 and warnings on 146 (FMCSA 64, NY corps 75, FCC 4, NC voter 2, IRS 1; NAD and Netsyms 0); 0 city changes in the four geocode splits; the one-line Florida city check is unchanged (94.7%); the Netsyms sample is unchanged.
- **A city field that repeats the state gives way to a place on line 2** (`k6`, #357): `1343 Ogden Ave` / `Bronx` with city `NY`, state `NY` reads city `BRONX`; before, city `NY` and line 2 left in `unparsed_remainder`. Only pre-split fields, only a line 2 of words that is a place of the state; a unit, a firm name or a city field that is a real place (`New York`) is unchanged. Corpus `city-is-state.jsonl`.
- **A line 2 that repeats the last line with a ZIP+4 is a copy** (`k6`, #760, part of #617): under the fields `TOWN`, `CA`, `90210`, a line 2 of `TOWN CA 90210 1234` (or `90210-1234`) is skipped with `second_line_skipped` and its +4 kept; before, it stayed in `unparsed_remainder` and hid the line 1 reading (`4 7983 ELM CT` keyed house number 4, street `7983 ELM`). A line 1 that starts with the row's own ZIP and four digits (`90210 1234 ELM CT`) is a ZIP+4, not house number 90210 and unit 1234: no house number, `repeated_text` and `missing_street_number`.
- A unit, a PO Box or a spelled-number street written before the city with no comma (`12 Oak Avenue, Suite 100 Tulsa, OK 74103`) no longer ends up in the city (#732).
- **A ZIP+4 written with a space instead of the hyphen** (`k6`, #519): `TOWN FL 33000 1234` reads city, state, ZIP and ZIP+4, as `33000-1234` does; before, the whole last line was left in `unparsed_remainder`. A short tail (`FL 33000 123`) and a number with no state before it are unchanged.
- A ZIP+4 with spaces around the hyphen (`OK 74103 - 2373`) and a unit after the ZIP (`OK 74103 Room 900`) no longer lose the last line: city, state, ZIP and the unit are read (#733).

#### Keys

- **A period between two digits stays in the key** (`k6`, #750): `BO PUEBLO CARR 2 KM 14.5` keys with `KM 14.5`, no longer the same as `KM 145`; `39.2 RD` and `392 RD` no longer share a key. Any other period is still dropped. Corpus `key-008`; `p28-punct-001` and `tools/corpus/emit_expect.py` follow. Over the seven key-comparison sources (36.9M rows) the property key changed on 6,150 rows (0.017%: Netsyms 2,520, FMCSA 210, FCC 122, NAD 101, NY corps 79, NC voter 27, IRS 16), the unit-level key on the same rows, warnings on 0; 0 city gains and 0 regressions on four splits, `oneline_fl` unchanged (94.7%), Netsyms sample unchanged in every total.

### Added

- **Puerto Rico urbanization** (#318): a new `urbanization` field (Rust `ParsedAddress::urbanization`, Python `urbanization`, the CLI JSON and the `addr_urbanization` column, the review tool and the demo). `27 CALLE LUNA URB LAS PALMAS, SAN JUAN PR 00926`, `URB LAS FLORES, CALLE 3 B-12` and the field form with `URB LAS PALMAS` on its own line (above or below the street) read urbanization `LAS PALMAS`; before, it was glued to the street name, left unparsed or put in `attention`. `to_usps()` has `urbanization` (`URB LAS PALMAS`), written by `lines()` above the street line (Pub 28 section 292); the Python `to_usps()` dict and the CLI `usps` object carry it, and the columns `urbanization` and `usps_urbanization` are available in the pandas and Polars helpers. The usaddress label is `LandmarkName`; RESO has no field for it ([`docs/reso-mapping.md`](docs/reso-mapping.md)). The key adds `URB NAME` as a last segment, only when set (`k6`; [`docs/key-format.md`](docs/key-format.md)). Puerto Rico only (state `PR` or a 006, 007 or 009 ZIP); `NUMBER URB NAME` with no Spanish street word stays the street (Pub 28 R3).

### Fixed

- **Spans of a unit read from the city field name `City`, and of a city read from line 2 name `Line2`** (#787): the #357 rule (city `NY`, line 2 a place of the state) had the same fault the other way round. The #244 rule moves the city text to line 2 to parse it, and the component spans kept `Line2`, which is empty in the input, so `ComponentSpan` did not index the input (`line1` `250`, city `Dept 06103`; `no_panic::fields_never_panic` failed about one run in ten). The spans now name the city field. Spans only: no key, warning or field changes. Fixed cases `unit_in_city_spans_index_the_input` and `city_on_line2_spans_index_the_input` in `no_panic.rs`.

## [0.6.2] - 2026-11-14

A second speed release. **No key changed** (still `k5`; nothing to re-key), and no output changed: the `ParsedAddress` of all 76,421 public suite inputs is byte-identical to 0.6.1 after every step, and the row-by-row key comparison on the seven private key sources (36.9 million rows; the release code against `v0.6.1` and against `v0.6.0`) found 0 differences in keys, unit-level keys, unit fields or warnings. The accuracy runs on the suite's v1 files, the geocode benchmark and the golden corpus give the 0.6.0 figures again.

### Changed

- **Faster: about 25% less time per parse than 0.6.1** (#701 and #703 G1 to G8). On one pinned CPU, the first 4,000 `natural` inputs, three alternating rounds beside a rebuilt `v0.6.1`: 7.93 to 5.98 µs per parse (−24.6%, 1.32x the parses per second), and 62,696 to 46,986 instructions per parse under callgrind (−25.1%). The benchmark suite's own speed run (4 CPUs): `parse_tokens` 82,331 to 98,830 per second, `parse_many` on four threads 324,740 to 426,574. Python `parse` on the corpus inputs: 123,826 to 150,949 per second. One address in Rust (criterion): 2 to 5 µs. The steps, each measured on the survey mix with the output hash unchanged:
  - `suffix_in` returns the plain suffix reading at once when no custom layer is loaded and the state-scoped table is empty (#701, −1.40%).
  - The tokenizer trims each piece with byte scans, trims to the alphanumerics once, and finds each piece's segment end and the later state or ZIP in one pass from the end (#703 G1, −5.57%).
  - `glue_place` and `Piece::sub` skip work they may throw away: unit and highway readings only for tokens that mix letters and digits, borrowed words, one city-end test per word, the period-split word joined on the stack (#703 G2, −5.19%).
  - The filtered lexicon tables (street suffix, unit, state, highway, directional, special) and the place keys are found through open-addressing hash indexes instead of a bloom test, a bucket and a binary search (#703 G3 −6.75% and G4 −3.53%).
  - Fewer allocations: joined runs, `drop_city_copy`, `highway_in` keys and the edge-group vectors are built on the stack or borrowed (#703 G5, −2.64%; 32.7 to 23.9 allocations per parse).
  - The place hash index, the any-state place index and the ZIP prefix table are written by `build.rs` as static data instead of built on the first parse (#703 G6): the first parse in a process takes 0.95M instructions instead of 17.8M, and one `doorplate parse` call takes 0.73 ms (mean of 300, pinned CPU) instead of 3.4 ms. The release binary grows from 5.2 to 6.7 MB and the wheel from 2.1 to 2.5 MB.
  - `is_placeholder` and `is_building_word` return false from the first byte when no shipped phrase can start with it (#703 G7, −1.70%).
  - `doorplate parse` writes each JSON record straight to a buffer instead of building a `serde_json::Value` (#703 G8): 100,000 stdin lines on one pinned CPU, 2.03 s to 1.24 s (−39%). `serde` is now a direct dependency of the CLI.

## [0.6.1] - 2026-11-13

A speed release with one `parse_tokens` label fix. **No key changed**: the `k5` keys of 0.6.0 stay as they are, so there is
nothing to re-key. Every `ParsedAddress` of the 76,421 public suite inputs is byte-identical to 0.6.0's, and the row-by-row
key comparison on the seven private key sources (36.9 million rows; release code against `v0.6.0`) found 0 differences in
keys, unit-level keys, unit fields or warnings. About 27% less time per parse than 0.6.0 (the instruction count and the wall time agree: −27.6% and −27%,
#672 and #684); speed, size and memory were re-measured on the release commit and are in
[`docs/speed-and-size.md`](docs/speed-and-size.md), and accuracy, unchanged, is in [`docs/benchmarks.md`](docs/benchmarks.md).

### Fixed

- `parse_tokens()` and `to_usaddress_tags()` label the dropped copy of a unit written twice (`123 B ELM ST B`, `STE 5` with `SUITE 5` on line 2) as the unit, where it had no label; `tag()` still shows the unit once (#652). Fields and keys are unchanged.

### Changed

- **Speed: twelve measured cuts, no output change** (#672 B6, B5, B3, B2, B1, B4+B7+B8, C6, C2, C1, C5, C8, C10; no key change, no parsing change). Each was checked on the survey's recipe (the first 4,000 `natural` suite inputs, callgrind, release build with frame pointers), with the `ParsedAddress` of all 76,421 public suite inputs byte-identical and 0 keys, warnings or unit keys changed on the seven key-comparison sources. The figures are each step against the one before it:
  - `longest_at` and `longest_ending` build no heap `String`: a one-word run passes the token text as it is, a longer run joins in a per-thread buffer, and a nested call gets its own buffer (#677). −4.94% instructions, 85.9 to 65.2 allocations per parse.
  - `tokenize` sizes its piece and token lists up front and keeps the words that follow each piece in one shared list, not a `Vec` per piece (#678). −2.47%, 65.2 to 58.7 allocations.
  - `state_base` reads a two-letter spelling from a 26×26 table; longer spellings and a custom layer's states use the lookup as before (#679). −3.91%.
  - `country::strip_trailing` first asks whether any country name can end with the last token (a list of the last words of the names), and joins candidates only if so; with a custom layer loaded the check always says yes, because a layer can add country names (#672 B2). −2.48% instructions, 58.7 to 53.2 allocations.
  - `find_zip` looks the ZIP's three-digit prefix up in an index of 1,000 starts and searches only that bucket of the sorted ZIP table; a key that is not five digits uses the full search (#672 B1). −0.96% instructions, allocations unchanged (53.2).
  - `assemble` and the tagger borrow the text of a one-token run (`Cow`, and `join_ref` at the 21 tagger sites that only read it) and allocate only where a field keeps the text; `assemble` also sizes its run list and span list up front (#672 B4, B7, B8). −5.68% instructions (1,516,123,655 to 1,429,950,845), 53.2 to 44.6 allocations, 2,949 to 2,878 bytes per parse.
  - The tagger records two feature bits in one pass over the tokens (a highway-prefix word, a special or box word) and `highway_at` and `box_line` return early when the bit is clear (#672 D1, feature bitset). −1.89% instructions together (highway −1.31%, box −0.58%); 0 keys, warnings or unit keys changed on the seven sources.
  - `Piece::sub` trims and offsets by bytes and skips the whole-piece check for a plain token that is the whole piece (#672 D2). −1.39% instructions (1,249,410,302 to 1,232,088,570), allocations unchanged (41.6); 0 keys, warnings or unit keys changed on the seven sources.
  - Section C of #672, measured on main at `58d4614` (1,429,950,959 to 1,273,333,285 instructions for the six together, −10.95%; 44.6 to 42.6 allocations and 2,878 to 2,849 bytes per parse; 0 keys, warnings or unit keys changed on the seven sources). Each test compares the fast path with the code it replaced:
    - `normalize_key_cow` classifies bytes with a 256-entry table in one branch-free pass (#672 C6). −4.22%.
    - `find_filtered` rules out a key from its first two bytes before hashing it (#672 C2). −0.65%.
    - `place_key_into` takes an ASCII branch per character before the general case-mapping (#672 C1). −1.93%.
    - `known_word` normalizes its word once for the suffix and directional tables (#672 C5). −0.30%.
    - `clean` takes an ASCII branch per character (#672 C8). −3.89%.
    - The placeholder tests in `assemble` and `is_placeholder` borrow the key when it is already one (#672 C10). −0.42%, two allocations fewer per parse.

## [0.6.0] - 2026-11-12

The `k5` key release. The match key is now `k5:` / `k5n:`, cut from the closed list of rules below and frozen; the next
key change is a `k6`. Every rule was measured row by row against the 0.5.1 keys before it merged. Accuracy, speed and
size were re-measured on the release commit (`a6a7df4`) and are on [`docs/benchmarks.md`](docs/benchmarks.md) and
[`docs/speed-and-size.md`](docs/speed-and-size.md); the documentation was swept against them (#528), so no page names
`k4` as the current key. Stored `k4` keys do not match `k5` keys: store the prefix and re-key.

### Added

- **A warning for a letter stuck to the house number** (#655, decision #653; warnings only, no key change): `123B ELM ST` raises `glued_number_letter` (the letters `A` to `D`; the new code is the 31st). The letter stays in the number and the key is `123B`, while `123 B ELM ST` and `123 ELM ST APT B` key as `123` (#487); the text cannot say a lettered house number from a unit written tight, and the counts over six sources (146,282 glued rows: 13% beside a bare, unit or spaced form, 14% in a `123A/123B/123C` run, 73% alone) did not separate them. Corpus `gnl-001` to `gnl-006`; `cty-street-002`, `hn-007`, `qk-004`, `reso-007` and `wn-005` now expect the warning.
- **`AddressNumberPrefix` in the usaddress labels** (#651; output only, no parse rule and no key change): a single letter written as its own token before the house number (`E 7379 OAK HOLLOW RD`, the Wisconsin form) is labelled `AddressNumberPrefix` and the number `AddressNumber`, as usaddress labels it, in `parse_tokens()`, `tag()` and `doorplate parse --usaddress`. **`tag()` changes for these inputs:** `AddressNumber` is `7379` with `AddressNumberPrefix` `E` (it was `AddressNumber` `E 7379`). `street_number` (`E7379`), every other output and the key are the same. A glued `E7379` stays one `AddressNumber`; the grid form (#311) and a lone letter (#312) are not covered. The full NAD has a one-letter `AddNum_Pre` on 363,734 of 99,226,272 rows (357,167 in Wisconsin). Benchmark suite, whole suite, coarse, all records: v1 92.4% to 94.4%, v2 93.5% to 95.6% (`hard` stratum 54.8% to 69.0% and 62.2% to 76.4%); the usaddress test files and the geocode splits score the same. The scoring scripts no longer leave records with this label out, so "shared labels" is 18,814 records (it was 18,401).
- **A number after a county road and a compass pair is a unit** (`k5`, #642): `4410 COUNTY ROAD SE 1234` and `4410 CR NE 12` read the highway `COUNTY ROAD SE` / `NE` with unit `1234` / `12` (the number was the street name, with no warning). Only `NE`, `NW`, `SE`, `SW`, and a number of one to five digits that ends its segment; a single letter (`COUNTY ROAD N 1234`), a number with a letter and a unit after it read as before. 2,593 rows in the full NAD (TX 2,423, OH 154, CO 16). Corpus `cd-001`, `cd-002`.
- **A hyphen with a space on both sides between the house number and a second number is a separator** (`k5`, #612): `1900 - 938 PAVILION DR` reads house number `1900`, unit `938` (the street name was `- 938 PAVILION`, with no warning), and `7310 - 7312 OAK DR` reads as the range `7310 7312 OAK DR`. Only with a US state other than NY, MA and HI; a Canadian province, no state, an ordinal and a word after the hyphen read as before. Corpus `hp-001` to `hp-006`. Seven sources, 36,920,703 rows: 456 property keys changed (FMCSA 350, FCC 45, IRS 22, Netsyms 17, NC voter mailing 13, NY corps 8, NAD 1), all also at unit level (912 counting both levels); warnings changed on 54 rows; city checks 0/0, `oneline_fl` unchanged, Netsyms sample +11 with warnings.
- **Street words after a box number are the road the box is on** (`k5`, #366; the key of a box does not change, 11 of 36.9M keys do): `PO BOX 190 ELM RD` and `P O BOX 2856 MEADOW RD` read box `190` / `2856` with street name `ELM` / `MEADOW` and suffix `RD`, with `missing_street_number`, instead of leaving the words as `unparsed_remainder`. The key, the USPS and RESO output and the slug stay the box's (`address_type` stays `po_box`; `is_dual` needs a house number). Two to four plain words ending in a suffix, on the box's line; a repeated suffix (`CHURCH ST ST`), a route number (`HWY 70 NORTH`), a digit in a word and a unit after the road stay unparsed. Seven sources, 36,920,703 rows: warnings changed on 1,686 rows (FMCSA 1,164, NY corps 362, IRS 98, FCC 39, NC voter 23); 11 property keys changed (NY corps 4, FCC 3, NC voter mailing 3, FMCSA 1; a box with a road and no house number was keyed on the road alone, now on the box), all also at unit level; city checks 0/0, `oneline_fl` and the Netsyms sample unchanged. `rg-144` changed (`PO BOX 12 N MAIN ST` was kept as a box with the street unparsed); corpus `br-001` to `br-006`.
- **`SO` written for south, last in the street after a suffix or a grid number, is the postdirectional** (`k5`, #269): `84 ELMHURST PL SO` and `88 ELM AVE SO.` read suffix `PL` or `AVE` and direction `S` (the name was `ELMHURST PL SO`, with no suffix); `640 E 3780 SO` and `330 SECOND AVE SO STE 450` likewise. `SO CAROLINA AVE`, `MAIN SO ST` and `CARY ST SO FLEISHER` keep `SO` in the name. About 2,100 rows in the seven sources' scan.
- **`NO` written for north before a street name is the predirectional** (`k5`, #470): `464 NO MAPLE AVE`, `88 NO BROADWAY` and `369 3/4 NO ELM AVE 51` read direction `N` and name `MAPLE`, `BROADWAY`, `ELM` (the name was `NO MAPLE`, with no warning, so the key said `NO MAPLE`). It needs a house number right before `NO` and a plain word or an ordinal after it. A short list of phrases keeps `NO` in the name (`NO NAME RD`, `NO BOTTOM RD`, `NO PONE RD`, `NO HEAD`, `NO WAY`, `NO MAN'S LAND`), and so does a bare number (`NO 5 RD`, which may be the abbreviation of "number"). `1234 NO 52ND ST` now reads north. About 5,000 rows of the full sources.
- **An opening parenthesis that is never closed no longer swallows the ZIP in a one-line parse** (`k5`, #516): `13 OAK DR (PINE HILL, DALE, CA 90000` reads the ZIP `90000` and no `invalid_zip` (the `(` is dropped, so the line reads as it does without it); a `(` closed later in the line, and the fielded parse, read as before. Corpus `pg-015`, `pg-016`.
- **A parenthesized group at the end of a line is read as the unit it spells, or kept out of the street and the unit** (`k5`, #291): `12 ELM ST (3RD FL)` reads floor `3` (it was unit `3RD` with `FL)` left over, or `3RD` as the city and `FL` as the state before a ZIP), `9 OAK ST (SUITE 120)` reads unit `STE 120`; a remark or name (`(REAR ENTRANCE)`, `(J SMITH)`, `(RT 28)`) is `unparsed_remainder` and no longer becomes a unit (`J`, `28`) or the city; a group glued to the word before it (`6 ELM ST(FARM)`) is split off instead of staying in the street name. A group in the middle of the street, a number after a highway word and a bare number in parentheses read as before. The unclosed `(` is #516. Corpus `pg-001` to `pg-014`.
- **A name after a unit, a credential after a name and `D/B/A` on line 2 are the attention line** (`k5`, #472): `12 ELM ST` / `STE 240, JANE DOE` (and `STE 240 JANE DOE`) keep unit `STE 240` with attention `JANE DOE`; `JANE DOE, DDS` and `C/O JANE DOE, CPA` take the credential into the attention line; `D/B/A OAKWOOD APTS` is a trade name; a unit that ends line 1 with the name on line 2 (`12 ELM ST STE 240` / `JANE DOE`) leaves the street name (the #471 shape). Field form only, as #350. Before, these were `unparsed_remainder`, or the unit stayed in the street name or was lost. Seven sources, 36,920,703 rows: 1,943 rows have a changed key at either level (the property key changes in 686: NY corporations 527, NC voter mailing 81, FMCSA 59, IRS 11, amateur radio 8, NAD and Netsyms 0), the rest the unit-level key; one-line city checks and the Netsyms sample unchanged. `rg-221` changed (`UNIT 12 BLU SPA`: attention, not unparsed); corpus `an-013` to `an-020`.
- **A ZIP+4 cut short with no hyphen keeps its ZIP** (`k5`, #606, #586): a ZIP field of seven or eight digits (`TX 7500112`) reads as its first five digits with `zip_repaired`, as `75001-12` already did (#275); before, the whole ZIP was lost (`k4n:` key, `invalid_zip`, `unparsed_remainder`). Six digits stay invalid. 15,136 of the 99,226,272 NAD rows have such a field (15,134 in Texas).
- **A single letter after `ROAD` or `RD` on a line with no commas is a unit, not the start of the city** (`k5`, #600): `44 MAPLE ROAD B ELMTOWN TX 75001` reads street `MAPLE RD`, unit `B`, city `ELMTOWN` (it read the city as `B ELMTOWN`). A letter that is a direction (`N`, `S`, `E`, `W`), a letter before a unit word, `O`, `D` and `L` (the start of `O FALLON`, `D HANIS`, `L ANSE`) and a city the place list knows keep their reading; with commas the letter was already a unit. Corpus `rl-001` to `rl-005`.
- **Benchmark suite `v2`** (#586; scoring only, no key change): `benchmarks/suite/v2/` scores the same 19,586 records as `v1` (which stays frozen) with a letter A to D after the house number counted as right whether the library reads it as the number's suffix or as a unit (the #487 convention). 241 records have such a letter; usaddress's figures do not move. doorplate on `main`, whole suite, coarse: 92.4% on `v1`, 93.5% on `v2`. Run it with `python benchmarks/suite.py compare --suite benchmarks/suite/v2`; `v1` stays the default for now. See `docs/benchmark-suite.md`.
- **A line 2 of digit-run filler is dropped as a placeholder** (#592, extends #51; warnings only, no key change): a line 2 that is only runs of one digit seven or more long, with at most one short number (`5555555 55555555 2`), raises `second_line_skipped` instead of `unparsed_remainder` or a unit.
- **A road number after `<WORD> ROAD` stays in the street for a closed list of states and words** (`k5`, #593, supersedes #315): `5 PRIVATE ROAD 1234, HOUSTON, TX` reads street `PRIVATE ROAD 1234` instead of the street `PRIVATE RD` with unit `1234`, and `RD` is written out so both spellings share a key. The list is 16 state and word pairs: `PRIVATE` (AL, AR, MO, OK, TX), `LEE` (AL), `POLK` and `UNION` (AR), `TOWN` (MN), `CURRY`, `FOREST`, `QUAY` and `TRIBAL` (NM), `PARK` (OH, TX), `RANCH` (TX). Every other `<word> RD n` (`44 MAPLE RD 46`), the same word in another state and an address with no state stay a unit. One to five digits, directly after `ROAD`/`RD`. Corpus `rn-001` to `rn-007`.
- **A unit designator before the street name, with the unit value on line 2, is that unit's type** (`k5`, #498): `123 APT OAK LN` / `1 100` reads street `OAK`, unit `APT 1 100` (before, the street name was `APT OAK`, with no warning, so the property key was wrong). NAD and Netsyms rows from college-town apartment complexes write the designator before the street and the value alone on line 2 (28 of 28 reviewed cards). Only for `APT`, `STE`, `SUITE`, `UNIT`, `RM` and their long forms, when line 1 has a name and a suffix after the word and no unit of its own, and line 2 is a bare unit value; no line 2, or a line 2 with its own designator, keeps the old reading.
- **A ZIP field of `0` to `0000` is no ZIP** (warnings only, no key change, #605, #586): NAD writes `0` where it has no ZIP (105,710 of its 99,226,272 rows, 14 states, Pennsylvania and Kentucky 75%); the field now reads as missing (`missing_zip`) like a blank or a null word (#419), where it raised `invalid_zip` and left `0` as `unparsed_remainder`. `00000` is a well-formed ZIP and stays; field form only. Corpus `nw-010`, `nw-011`.
- **A bare number before a designated unit on line 2 is the first unit** (`k5`, #607, #586): `4212 OAK DRIVE` / `5 APT 12`, `3 # 305`, `2 UNIT 14` read unit `5` and second unit `APT 12` (before, the number was left over with `unparsed_remainder` and the unit key held only `12`). NAD builds its sub-address from its floor, building and unit columns without the words; 319,542 rows of the full NAD have this shape. Line 2 only; the property key does not change.
- **Line 1 that ends with the row's own state and ZIP holds the last line, in field form** (`k5`, #614, #585): `214 N PARK AVE OAKLAND NE 68045` with the fields `BARNESTON`, `NE`, `68309` reads street `PARK AVE`, city `OAKLAND`, ZIP `68045` instead of a street name holding the city, state and ZIP (and `possibly_truncated`). The fields give way when they differ; off when the state field is absent or differs, and when line 2 is given. The one-line form is unchanged. 72,119 full Netsyms rows in NE, KS and ND (OpenAddresses county sources)  and 939 rows of the other sources. In the Netsyms sample comparison against 0.5.1 this is the whole rise in `mismatch city` (0 to 5,851) and most of the rise in `mismatch zip5` (5,850 rows start to differ): the harness compares the city and ZIP columns, which in these county files hold one placeholder pair per file, and the parse now reads the city and ZIP written at the end of line 1 (all 5,851 rows are of this form, 39 files; #671). The 2,379 rows that stopped differing in `zip5` are ZIPs the 0.6.0 repair rules now keep (`zip_repaired`; #541, #606).
- **A page comparing doorplate with libpostal** (docs only, #215 step 1): what each does, how libpostal's twenty labels map to doorplate's fields, `expand_address` against the key, and the Senzing model that the later measurements will use. No libpostal figures yet.
- **Review tool: changed-rows queue** (tooling only, #568): `tools/review/changed_queue.py` builds a seeded, stratified review queue of the rows whose key, unit key or warnings changed between two `key_diff.py dump-all` directories, with the earlier reading shown under the current one. Counts only on stdout.
- **Determinism checks** (tooling only, #567): `tools/compare/phase_g_check.py` compares the WebAssembly build with the native tool (all 30 output columns) and one rayon thread with thirteen (keys, warnings, unit fields) on a seeded sample of up to 10M rows, counts only.
- **A unit before a street with no suffix word is a unit, and so is one repeated on line 2** (`k5`, #529): `242 APT B EXAMPLE` and `1250 UNIT 12 CAMINO REAL` read the unit `APT B` / `UNIT 12`; a line 2 of `#` and the same value is dropped as a copy (`second_line_skipped`). Not `BLDG`, not a direction-letter value (`APT S OLD 63`, #498). Property key changed on 106 and unit-level key on 220 of 36.9M rows in the seven key-comparison sources (the two overlap; Netsyms 73 and 187, FMCSA 22 and 22, FCC 5, NY corps 3, IRS 2, NAD 1). Corpus `ubs-008` to `ubs-015`.
- **A road number written before the road type stays in the street name** (`k5`, #542, #316): `331 5659 PRIVATE ROAD`, `331 1217 COUNTY ROAD`, `2210 3315 FM RD` and `331 5659 FARM TO MARKET RD` read the street `5659 PRIVATE` / `1217 COUNTY` / `3315 FM` with suffix `RD` instead of the street `PRIVATE RD` with `5659` left over and `multiple_addresses`, so different roads no longer share one key (about 80,000 rows, mostly Texas). Only `ROAD`/`RD`, a number of three or four digits and the road words `PRIVATE`, `COUNTY`, `STATE`, `FM`, `FARM TO MARKET` take it. Corpus `np-013`, `np-019` to `np-025`.
- **`LEFT`, `RIGHT`, `BACK` and `ADU` on line 2 are a unit type** (`k5`, #545): `816 EXAMPLE ST` over `RIGHT` reads the unit type `RIGHT` instead of an `unparsed_remainder`, with `non_standard_abbreviation` (Pub 28 lists none of them) and no `missing_unit_number`; `ADU B` and `2 ADU` carry a value. The USPS line writes the value as `# n` and leaves the bare word out. On the street line they stay words of the name. `PRIMARY`, `DUPL` and the other plain words stay unparsed. Corpus `bw-006`, `bw-012` to `bw-017`.
- **The second number after the house number is a unit** (`k5`, #544): `1301 3108 W OAK ST` reads house number `1301`, unit `3108` instead of leaving `3108` as `unparsed_remainder` (about 100,000 rows, mostly Netsyms). The house number never changes; where the second number used to be read into the street name (`4401 6204 SAFELITE BLVD`) the street key loses it, and the unit-level key gains the unit. A split ordinal (`26889 263 RD ST`) stays in the street. A second number equal to the first is dropped with `repeated_text`; `0`, a one or two digit number before a name (`12 4 ELM ST`), `PRIVATE`/`COUNTY` roads (#542), a run of house numbers and a grid street (`820 1575 NORTH AVE`) stay as they were; New York, Hawaii and Massachusetts keep the pair rule. `PRIMARY`, `SECONDARY`, `DUPL` and `DUPLEX` after a number on line 2 are a provider's labels, not units (`69 SECONDARY` stays unparsed with its warning, #320). Corpus `np-010` to `np-017`.
- **Two digits and three are a building and a unit** (`k5`, #591): outside New York City, Hawaii and Massachusetts `31 208 BIRCH LN` reads house number `31`, unit `208` instead of the one number 31208 (#523 had joined them; the join stays where a designator, a range, a grid street or a split ordinal leaves no slot for the unit). Corpus `np-004`, `np-005`, `np-030`, `np-031`.
- **A range stays a range** (`k5`, #590): a second number 1 to 20 above the first with the same parity (`7310 7312 OAK DR`) is the other end of a range, not a unit: it stays `unparsed_remainder` with `multiple_addresses`, as before #544. Other second numbers (`7310 7315 OAK DR`) are still the unit. Corpus `np-026` to `np-029`; `rg-137` changed back.
- **Progress lines in the long-running tools** (tooling only, #524): `key_diff.py dump` and `dump-all`, `probe_scan.py` and `disable_check.py` print `##progress` lines (`step`, `sub`, `pct`, `label`) beside their usual output, so a wrapper can show how far along a run is and about when it ends. See `docs/tools/harness.md`.
- **A letter A to D before a suffix word is a unit, and before AND it stays in the street** (`k5`, #487, #466): `12 A FERN BRIDGE DR` reads the letter as a unit when the street's own suffix comes later (the guard for `123 A ST` stays), and `120 A AND M LN` keeps the letter in the street name. Corpus `nlt-015` to `nlt-020`.
- **Review tool: rule queues** (tooling only, #524): `tools/review/rule_queue.py` builds a queue of the rows one rule decides, showing doorplate as it is against doorplate with the rule's tagger call sites switched off (`DOORPLATE_DISABLE`, the `rule_disable` example), and the page offers `rule_right` / `rule_off_right` / both right / both wrong; `--score` gives the share of changed rows where the rule is wrong, weighted by source. See `docs/tools/review.md`.
- **Review tool: map-checked verdict, a letter view and "try these labels"** (tooling only, #524): a new verdict `map_checked` (key `m`, in the labeling panel) for a row looked up on a real map that is understandable but no rule can fix (a misspelled name colliding with a suffix, numbers out of order); it keeps the labels, a reason (`name_suffix`, `numbers_out_of_order`, `other`) and the note, and the shape-only export keeps the reason. An "On a letter" card draws the Pub 28 delivery lines on an envelope for doorplate's reading, the correction box and the current labels. "Try these labels" (`t`) parses the fields built from the labels and shows the key, warnings and letter. See `docs/tools/review.md`.
- **A second number after the house number is read by state** (`k5`, #313, #501, #502): a pair is the house number in a New York City ZIP, Massachusetts (one to three digits and two) and Hawaii (two and three or four), kept as written and keyed like its hyphenated twin (`41 12 80TH AVE`, `91 410 HALEKI ST`); elsewhere two digits and three are one number (`12 345 ELM RD` is 12345) and a different number before an ordinal street is the unit (`123 104 11TH ST`). The unit-level key changes on 9,047 of 36.9M rows in the seven key-comparison sources (pairs 6,779, joins 1,128, units 1,140; NY corps 3,859, FMCSA 1,968, Netsyms 1,891, FCC 1,154); the property key on 8,683. Corpus `np-001` to `np-009`.
- **A unit between the house number and the street is a unit** (`k5`, #296): `123 SUITE A OAK ST` is unit `STE A` on street `OAK ST` instead of the street `SUITE A OAK`, with a lone direction (`123 APT 2 N MAIN AVE`), a range house number or a route after the unit; `APT`, `BLDG`, `RM`, `STE` and `UNIT` with a value that is not an ordinal. The property and unit-level keys change on 1,788 of 36.9M rows in the seven key-comparison sources (FMCSA 564, Netsyms 74, NY corps 88, FCC 79, NAD 39, IRS 37, NC voter 13). Corpus `ubs-001` to `ubs-007`.
- **`CND`, `COND`, `CONDO`, `SITE` and `CAMPSITE` with a value alone on line 2 are a unit** (`k5`, #321): `CND 101` is `UNIT 101` and `SITE F9` is `SPC F9`, both with `non_standard_abbreviation`; the word alone is the type with `missing_unit_number`. They stay words of the name on the street line, and `UNIT LEFT`, `FLOOR 2 LEFT` and `CONDO OR 327` are left for later. Corpus `uw-001` to `uw-007`.
- **33 mail names are added to the place list** (`k5`, #486): Queens, Bronx and Manhattan mail names (`BRIARWOOD`, `JAMAICA ESTATES`, `LAURELTON`, `QUEENS`, `MANHATTAN`...), Los Angeles ones (`ARLETA`, `VALLEY GLEN`), military installations (`FORT CAVAZOS`, `JOINT BASE LEWIS MCCHORD`, `HILL AIR FORCE BASE`) and a few island and neighborhood names (`HILTON HEAD`, `PALOS VERDES`, `SOUTH MOUNTAIN`), from a hand-kept `tools/places/extra_places.tsv` that `build_us.py` reads; `NEW YORK CITY` is a variant of `NEW YORK`. A comma-less line like `100 EXAMPLE BRIARWOOD NY 11435` finds the city instead of putting it in the street. The Queens mail names also fix the Queens house-number rule for their addresses (`164-01` keys as `16401` whatever the Queens name is, 17,500 sampled rows) and `QUEENS` or `MANHATTAN` as a city no longer raises `city_is_county` (9,300 rows).
- **A direction after a lone `BOULEVARD` or `PARKWAY` is a post-direction** (`k5`, #549): `55 BOULEVARD E` and `55 PARKWAY W` read as the street `BOULEVARD` / `PARKWAY` with direction `E` / `W`, like the spelled-out `BOULEVARD EAST`, so the USPS line reads back to the same key (7,600 NAD rows did not). After any other lone suffix word a letter stays in the name (`AVENUE N`, `ROAD N`).
- **Probes for #558, #559 and #560** (tooling only): `unit-then-stray-word-line2`, `spelled-unit-line2` and `thousands-comma-number` in `tools/harness/probes.py`, with matching cases and near misses.
- **The same unit written twice is kept once** (`k5`, #550): `100 EXAMPLE AVE STE 5` over `SUITE 5`, `APT 6B APT 6B` or a letter the street gave and line 2 repeats keeps one unit and raises `repeated_text`, so the USPS line is `STE 5`, not `STE 5 STE 5`, and reads back to the same unit key. A different second unit (`STE 5` and `STE 6`, `FL 2` and `UNIT 2`) is kept. The unit-level key changes; the property key does not.
- **A ZIP+4 with letters keeps the ZIP5** (`k5`, #541): `CA 90001-12AB` or `93313-97ND` (an extension of up to four characters with a letter) is read as ZIP `90001` with the extension dropped and `zip_repaired`, in the ZIP field and in a one-line string; before, the whole ZIP was invalid and the key lost its ZIP (`k4n`). 115,272 rows in the 289M-row scan, nearly all Netsyms.
- **`UNITED STATES HIGHWAY 27` reads as the US highway** (`k5`, #543): `UNITED STATES HIGHWAY`, `UNITED STATES HWY`, `U S HIGHWAY` and `U S HWY` before a route number are the `US HIGHWAY` prefix, so `4212 S UNITED STATES HIGHWAY 27` keys as `US HIGHWAY 27` like `US HWY 27`, with no `possibly_truncated`, and the USPS output reads back. 238,048 NAD rows were keyed under the spelled-out name; a name with no route number (`UNITED STATES POSTAL SERVICE WAY`) is unchanged.
- **`OLD UNITED STATES HIGHWAY 27` and `UNITED STATES HIGHWAY 41-45` read as the US highway** (`k5`, #608, follow-up to #543): the spelled-out prefix is read as `US HIGHWAY` also after a leading word (`OLD`, `BUSINESS`) and before a route pair written `n-m` or `n/m`, keeping the word and the pair, so the keys match the abbreviated spellings and the false `possibly_truncated` on long lines is gone. About 10,595 rows in the full NAD street names were keyed under the spelled-out name. Corpus `ush-007` to `ush-012`.
- **A probe for a New York City place plus a repeated NEW YORK / NY** (tooling only, #553): `nyc-city-repeat` in `tools/harness/probes.py` (the text form and the city field of a New York City ZIP), with matching cases and near misses.
- **Probes for #544 and #545, a targeted probe scan and a flagged-only queue** (tooling only): `two-numbers-before-street` and three single-word probes for line 2 (`line2-word-description`, `-position`, `-other`) in `tools/harness/probes.py`; `probe_scan.py --only A,B` counts just those probes (to draw a queue without a full pass); `probe_queue.py --flagged-only` draws only from the matches the parser flags.
- **The changelog merges by union** (repository only): `.gitattributes` sets `merge=union` on `CHANGELOG.md`, so two branches that both add a line at the top merge locally without a conflict.
- **`NO_PROBE` reasons for #549 and #550** (tooling only): the two issues found by the USPS round-trip scan are counted by that scan, not by a text probe, so `probes.py --coverage` passes.
- **The USPS round-trip scan** (tooling only, #524): `tools/harness/shape_scan.py --mode roundtrip` writes the USPS lines of every row with a key, parses them again and counts the shapes of the rows whose property or unit key changes, per source and state (`docs/tools/harness.md`).
- **Probes for #541 to #543** (tooling only): `zip-plus4-letters` (a ZIP+4 with letters, also on the ZIP field), `number-before-road-type` (`331 5659 PRIVATE ROAD`) and `united-states-highway` (`UNITED STATES HIGHWAY 27`) in `tools/harness/probes.py`, with matching cases and near misses; #544 and #545 get `NO_PROBE` reasons (decisions counted by the leftover-shape scan).
- **The leftover-shape scan** (tooling only, #524): `tools/harness/shape_scan.py` parses every row of the probe scan's inputs and counts the shapes of the input and of the leftover text for each failure warning, per source and state, with no name or street in the output (`docs/tools/harness.md`).
- **A probe for Star Routes** (tooling only, #538): `star-route` in `tools/harness/probes.py` (`STAR RT BOX 12`, `STAR ROUTE 2`), with matching cases and a near miss (`FIVE STAR RD`).
- **A probe for every new or promoted rule issue is now a written rule** (docs only, #465): `docs/change-checklist.md`, the pull request template and `docs/tools/harness.md` say that an `area:rules` issue gets a probe or a `NO_PROBE` reason in the next PR of its batch; the scan's `--coverage` gate already enforced it.
- **Probes for #519 and #529** (tooling only): `zip-plus4-with-space` (`TOWN FL 33000 1234`) and `unit-before-street-residual` (`242 APT B ESPLANADE`) in `tools/harness/probes.py`, with matching cases; the scan refuses to start while an open rule issue has neither a probe nor a reason.
- **Probes for a number and a word on line 2 under a highway or a street with no suffix word** (tooling only, #531): `digit-word-line2-highway` and `digit-word-line2-nosuffix` in `tools/harness/probes.py` (`1 STORY` under `STATE ROUTE 144 WEST`, `4 BARNS` under `S 100 W`), with matching and near-miss cases; they size the shapes the #320 rule leaves, ahead of a precision queue.
- **A care-of or attention line with no street, box or unit gets `missing_street_number`** (output only, #509): `C/O ACME TIRE`, `C O ACME CORP` or `ATTN JANE DOE` as the only street line has no key, as before, and now says why instead of looking as complete as a parsed row. A line with a street, box or unit is unchanged; keys are unchanged.
- **A number and a plain word on line 2 is a unit with a warning** (`k5`, #320): `816 SLADE ST` / `3 RIGHT`, `12 STORY`, `40 SECONDARY` or `408 SOUTH` reads the number as the unit; the word stays unparsed, so `unparsed_remainder` still shows and the USPS line writes only the number. A street suffix word (`46 AVE`) or a number of more than four digits is left unparsed. Evidence: 29 of 50 reviewed cards, about 110,000 rows; reverses the `408 SOUTH` and `640 SOMERSET` cases of the first #320 rule (`bw-003`, `bw-005`).
- **A number before a designator word on line 2 is the unit, and a directional street name keeps its bare unit** (`k5`, #320): `1700 OAK PKWY` / `4 REAR` is `REAR 4` and `4 APARTMENT` is `APT 4`, where the number was left in `unparsed_remainder`; `1700 SOUTHWEST PKWY` / `1 9` now finds its unit. Unit-level keys change on 322 of 36.9M rows in the seven key-comparison sources (the property key on none); a number with a plain or compass word (`640 SOMERSET`, `408 SOUTH`) stays unparsed on purpose. Corpus `bw-001` to `bw-005`.
- **A secondary check on fastaddress's hand-labeled messy addresses** (docs only, #511): `docs/benchmarks.md` has aggregate scores on 337 distinct labeled owner-mailing strings (272 in scope: tokens 95.0% against `usaddress` 93.1%, whole address 73.5% against 59.6%; selected hard cases, so read the gap as an upper bound), with the circular `clean` set left out and said so; `docs/data-policy.md` lists the source as local-only.
- **`speed_python.py` times fastaddress when it is installed, and the speed page compares** (tooling and docs only, #511): `fastaddress` is the `usaddress` model in Rust; `docs/speed-and-size.md` has a section with one run (like for like it takes 0.75x the time of `parse_tokens`, 9.5x faster than `usaddress.parse` on the corpus inputs) and the check that its output equals `usaddress`'s on 59,000 inputs.
- **A probe for a care-of or attention line with a name and no street** (tooling only, #509): `careof-name-only` in `tools/harness/probes.py` (`C/O ACME TIRE`), with matching and near-miss cases; #509 asks what the output of such a line should be.
- **The roadmap names the 0.6.0 plan and every open issue** (docs and tooling only): a "Next: 0.6.0" section with the planned order, the open issues found since 2026-11-01 listed in "Waiting", the closed ones removed, and `tools/docs/issue_states.py` now checks the 0.6.0 section, the 0.6.0 backlog row and tracker #416.
- **Probes for a split five-digit house number and a bare unit number after the house number** (tooling only, #501, #502): `space-split-long-number` (`12 345 ELM ST`) and `bare-unit-number-after-house-number` (`123 104 11TH STREET`) in `tools/harness/probes.py`, with matching and near-miss cases; both came out of the `queens-space` precision queue (#313).
- **A probe for a unit repeated as `# N` on line 2** (tooling only, #499): `unit-repeated-as-hash` in `tools/harness/probes.py` (`SPC 249, # 249`), with a matching case and a near miss; #499 came out of the `unit-marker-after-suffix` precision queue (#471).
- **Review tool: `--open` fails quietly** (tooling only): when no browser can be opened (WSL has none), the server prints `could not open a browser; open the URL above` instead of the `xdg-open` list of missing browsers.
- **Probes for a building name after the street and a stray designator** (tooling only, #495, #498): `building-name-after-street` (`123 ELM CIR, ELM CREEK CONDOMINIUMS`) and `stray-designator-before-name` (`4704 APT CLARK LN`) in `tools/harness/probes.py`, with matching and near-miss cases; both issues came out of precision queues (#321, #296).
- **The geocode benchmark scored as its paper does** (tooling and docs only): `benchmarks/geocode_paper_compare.py` prints F1 per label, the overall F1 and the paper's weighted Parsing Score for doorplate and usaddress, and `docs/benchmarks.md` sets the `test` result beside the five models of Yin, Li and Goldberg (arXiv:2310.14360): doorplate F1 .972 and Parsing Score 144.1, against .909 and 133.3 for GPT-3.5 and .991 to .997 and 147.4 to 148.4 for the trained models; on `dev` .963 and 142.6.
- **A probe for a letter after the house number** (tooling only, #487): `letter-after-number` in `tools/harness/probes.py` (`123 B MAIN ST`), with matching and near-miss cases; #487 asks whether such a letter is the number's suffix or a unit.
- **Probes for #482 and #483** (tooling only): `region-phrase-as-state` (`TRENT, WEST TEXAS 79561`) and `successors-assigns-line1` in `tools/harness/probes.py`, with matching and near-miss cases; both issues came out of the first probe precision queues.
- **A probe for a city that starts with a state name** (tooling only, #480): `state-word-city-no-state` in `tools/harness/probes.py`, with matching and near-miss cases. `docs/benchmarks.md` also records a secondary check on Senzing's libpostal test set (aggregates only; the data stays in `local-data/`).
- **Review tool: foreign and Puerto Rico buttons, reset, the original line, richer answers** (tooling only): new verdicts `foreign` (`o`) and `puerto_rico` (`p`; the row is also copied to `puerto-rico-queue.jsonl` for the Puerto Rico epic, #332). The original one-line string stays at the top of the card (with a Copy button) and **Reset** (`r`) puts it back in the box. The doorplate reading is one horizontal line of chips like usaddress's, and when the one-line parse keys differently from the fields parse the card shows both. "Mark the parts instead" is always shown. Notes history is 20. Removed from the page: Source noise, Skip, and the move-words buttons (`[`, `]`; `noise` and `skip` stay valid in old answers). Each answer now also keeps `original_line`, `oneline_parse`, the strings tried (`attempts`), `elapsed_ms` and, for labels, `parser_labels`. See `docs/tools/review.md`.
- **Precision queues from the probe scan** (tooling only, #465): `tools/review/probe_queue.py` builds one comparison queue per probe from the matches `probe_scan.py` kept, in a random order and in turns across the sources, so a reviewer can measure how many of a probe's matches are wrong. See `docs/tools/review.md`.
- **`run_probe_scan.sh`** (tooling only, #465): starts the probe scan in the foreground and ends with a banner and a terminal bell saying DONE, STOPPED (exit status 3: resume with the same command) or FAILED; `probe_scan.py` returns 3 for a stop or failed chunks.
- **The unsampled probe scan** (tooling only, #465): `tools/harness/probe_scan.py` counts every probe over every row of whole sources (records files, the raw NAD file, the Netsyms SQLite database) in parallel chunks, keeps the identity of each match (no text) and resumes after a stop; it refuses to start while `probes.py --coverage` fails. Counts per source, role and state, hits capped per probe and chunk by a seeded order, a manifest with the hash of the patterns, a progress log and `status.json`. See `docs/tools/harness.md`.
- **Probes for fourteen more open issues** (tooling only, #465): #384, #387, #388, #397, #419, #435, #466 to #473 join the backlog probes in `tools/harness/probes.py`; #410 is excused in `NO_PROBE` (research). Four probes use the fields or a function instead of one pattern (`city-state-zip-twice`, `null-word-field`, `repeated-state-or-county`, `city-placeholder`), so `probes.py --coverage` exits 0 again. Each has matching and near-miss cases in `test_probes.py`.
- **Review tool: "Save labels, usaddress right too"** (tooling only, #461): on a comparison card, the labeled panel has a button (key `y`) that saves the labels and records that usaddress was basically or fully right (`usaddress_right: "mostly"` or `"full"`), for rows a correction string cannot express (a missed unit designator, a building name). The comparison table counts the row under usaddress right; the exports keep the grade and the label shapes. `docs/tools/review.md` has the details.
- **The Try page, a guided path, a sample file and an anonymize mode** (site and `crates/doorplate-wasm` only, no change to the library, its API or any key; #434): step 1 is the address box (Enter parses and brings the result into view, a Clear button, an empty state, a hint that nothing leaves the machine); step 2 offers a sample CSV of 300 invented addresses (`site/demo/sample-addresses.csv`, from the seeded `tools/docs/make_sample_csv.py`), downloadable or loaded into the file section, with the visitor's own address as an optional last row; step 3 anonymizes the parsed output. The CSV section can now **anonymize** a file in the browser (`doorplate::Anonymizer` through the new wasm export `anonymize_batch`; columns chosen like the parse mode, one browser-drawn seed per file, unticked columns dropped unless kept on purpose). The wasm module grows from 3,820,709 to 3,858,131 bytes (+37 KB, +1.0%; 1,526,548 to 1,538,783 gzipped, +12 KB). `tools/docs/smoke_demo_csv.py` walks the whole path.

### Changed

- **A half before a lone direction letter is a fraction** (#387, key change, held for the `k5`): `10 1 2 N MAIN ST` is house number `10 1/2`, predirectional `N`, street `MAIN` (`3 4` and `1 4` likewise); before, `1 2 N MAIN` was the street name. Only `N`, `S`, `E` and `W`, and only when a street word of two letters or more follows in the same segment; any other lone letter (`10 1 2 B ELM ST`) stays apart. Review: the `half-before-lone-letter` probe queue, 29 of 30 cards wrong, none an initial or a unit letter. The key comparison against `main` over the seven sources (36.9M rows) changes 1,673 keys (FMCSA 1,642, Netsyms 28, IRS 3, none in the other four), all lines of the shape number, two digits, direction letter, street word; 19 of the FMCSA rows read the letter as the street name (`N ST`). The unit fields change on the same rows, and the Netsyms sample comparison removes 28 number mismatches against the carrier file and 25 flagged rows, with no warning code moving. Corpus: `lf-009` flips, `lf-010` and `lf-011` added. Ledger: `docs/usps-pub28-notes.md`.
- **A letter `A` to `D` after a plain house number is a unit, not the number's suffix** (#487, key change, held for the `k5`; the owner's decision of 2026-11-03, reversing the `k4` reading of #270 and #297): `123 B MAIN ST` is house number 123, street MAIN ST, unit B (it was `123B`), and `428 B SOUTH MAIN ST` is number 428, unit B, street SOUTH MAIN ST. `ambiguous_number_letter` stays on it. Unchanged: a next word that is a single letter (an initial), a street suffix (`123 A ST`), a unit or box word, a grid or lettered number (`N165 B OAK RD`), and the letters `E` to `Z` (`12 F OAK ST`, `9311 J W CLAY BLVD`). A unit written with a designator keeps the first unit slot and the letter is the second (`123 B MAIN ST APT 4`); with two other units the letter is left unparsed. The reviewers' reading was a unit on 23 of 26 `A` to `D` cards (88%); the provider labels (NAD, NC voter) put the letter in the number in 85% to 88% of rows and are not followed. Key comparison against `main` over the seven sources (36.9M rows): 35,365 keys change (FMCSA 15,731; NY corps 6,436; NAD sample 3,634; Netsyms 3,383; NC voter 2,749; FCC 2,526; IRS 906), 31,310 of them a plain `digits LETTER word` line (letters A 13,647, B 11,346, C 3,679, D 2,638; 4,113 before a direction) and the rest the same with a period or another spacing; the first unit changes on most of the same rows and the second unit on 2,504 (a designated unit keeps the first slot and the letter takes the second). Corpus: `nlt-001` to `nlt-006`, `nlt-010`, `rg-070`, `wn-001` to `wn-004` and `wn-006` now expect the unit; `nlt-011` to `nlt-014` are new. The geocode benchmark does not move (dev and train: tokens 98.7%, whole address 94.3% and 94.2%, before and after): its labels keep the letter in the street name, so both readings miss it alike.
- **A cut-off care-of line is read as the address, and `C O` is a care-of word** (#473, key change, held for the `k5`): a care-of line of 30 characters or more with a name, a house number and one to three plain words but no street suffix (`C/O JANE DOE 123 SAN JACINTO EXTRA`) now has the street (the words after the number) and `possibly_truncated`; before it was all attention text with no street, no key and no warning. Shorter lines and the other shapes are unchanged. `C O` without the slash is read like `C/O`. Key comparison against `main` over the seven sources (36.9M rows): 789 keys change (FMCSA 658, FCC 82, IRS 41, NC voter 3, NY corps 3, Netsyms 2; NAD sample 0): 121 rows gain a key (all `C/O` lines, all with `possibly_truncated`), 125 lose one (`C O ACME CORP`-style name-only lines that had a street named for the name; they now have no street, like `C/O` lines), 543 keep a key without the care-of words in the street name (mostly `C O` lines); another 27 change a warning only. CA unclaimed, the biggest source of cut-off lines, is not one of the seven: 1,244 of its care-of lines are read this way. Corpus `cof-011` to `cof-013`.
- **Null words: a bracketed `<NULL>` is dropped, a city, state or ZIP field that is only a null word is left out, and the city stand-ins are their own list** (#419, #468; key change, held for the `k5`): `123 <NULL> OAK ST` is `123 OAK ST` (the street name was `<NULL> OAK` and the key carried `%3CNULL%3E`; any case, only the bracketed form); a ZIP or state field of `NaN`, `null`, `none`, `undefined` or `n/a` is no ZIP or state (`missing_zip` / `missing_state`, where it was `invalid_zip` or `unknown_state` and `unparsed_remainder`), and a city of `NaN`, `nan` or `NAN` is no city (`Nan`, `NAN` inside a street name and a care-of `NAN LEE` stay names; the one-line form is not covered). The city field no longer uses the street-line `[placeholder]` list but a short `[city_placeholder]` list in `special.toml` (`NOT STATED`, `UNKNOWN`, `NONE`, `N/A`, `NA`, `NULL`, `UNDEFINED`, `SAME`, `SAME AS ABOVE`, `NOT KNOWN`, `ADDRESS UNKNOWN`, `NO ADDRESS`, `NO PHYSICAL ADDRESS`: the phrases that occur as a city value); a city of `CONFIDENTIAL`, `NO SITUS` or the like (none in the sources) is kept as a city now. Key comparison against `main` over the seven sources (36.9M rows): 15,318 keys change, every one a line with `<NULL>` (Netsyms 14,608 of 1.14M, NAD sample 710 of 1M; none in the other five sources); 113 more rows with `<NULL>` change only a warning, and one FMCSA row changes warnings (a null word in its ZIP). Corpus `nw-001` to `nw-009`.
- **A campus box with two plain words, a route word with no route number, and a misspelled post office** (#384, key change, held for the `k5`): `ELM HALL BOX 3310` and `DUKE CAMPUS BOX 93674` are a box with the words as the attention line (the #373 rule took exactly one plain word, and never a street suffix); `STAR RT BOX 71E1` and `STAR ROUTE BOX 309` are the street (`STAR RT`) with the box value as a unit, as the reviewers read them, and keep `missing_street_number`; `POST OFC BOX`, `POST OFICE BOX` and `POST OFFIC BOX` (21, 14 and 11 lines in the seven sources) are PO boxes. Key comparison against `main` over the seven sources (36.9M rows): 3,958 keys change (NC voter 3,140, FMCSA 576, FCC 194, IRS 35, NY corps 13; NAD sample and Netsyms 0): 3,301 street keys become box keys and 657 stay street keys without the box in the street name. Before, all but about 15 of them had `missing_street_number`. Corpus `cb-011` to `cb-016`.
- **`KY` and `TR` after a compass word and before a number are the road, not a suffix** (#388, key change, held for the `k5`): `88 NORTH KY 8` is the predirectional `N` and the street `KY 8`, and `1234 EAST TR 56` is `E` and `TR 56`; since #325 the compass word became the street's name with `KY` or `TRL` as its suffix and the number a unit. The key comparison against `main` over the seven sources (36.9M rows) changes 124 keys (FCC 7, FMCSA 43, NAD sample 74; none in the other four), every one a line with a compass word, `KY` or `TR` and a number, and each gains the predirectional; the unit fields change on the same 124 rows (the number is no longer a unit), and 56 rows lose `non_standard_abbreviation` (`TR` was read as `TRL`). Corpus `cn-011` to `cn-015`.
- **A placeholder city (`Not stated`, `Unknown`) is no city** (#468, no key change): a city value that is a whole `[placeholder]` phrase is left out, so `city` is empty, `place` comes from the ZIP when it can, and `missing_city` is raised; before, the stand-in was kept as the city with no warning. The key never held a city, so keys and unit fields are equal to the build before over 36,920,703 rows of the seven sources (0 changed); warnings changed on 195,224 rows, each only by the added `missing_city` (NAD 194,045, 19.4% of its 1M rows; NY corporations 748; FMCSA 395; IRS 30; NC voter 4; FCC 2; Netsyms 0). The slug of those rows no longer carries the stand-in. Corpus `pcity-001` to `pcity-005`.

## [0.5.1] - 2026-11-01

### Added

- **MessyStreets ingest blanks the markup's missing-value strings and decodes HTML entities; `messy_score.py --joined`** (tooling only, #323, #419): `NaN`, `undefined`, `null`, `none` and `n/a` in the city, state or ZIP are nulls, so the review queue no longer parses `IL NaN`; `--joined` scores the cleaned fields. No library change.
- **`--cache-usaddress` for the benchmark scripts** (tooling only): `benchmarks/suite.py` and `benchmarks/speed_python.py` can reuse the usaddress predictions and timings stored by an earlier run (same usaddress version and inputs; a timing also needs the same machine and CPU count), so a re-benchmark of doorplate does not run usaddress again. The report marks cached rows and their date. See `docs/running-benchmarks.md`.

- **Parse a CSV file in the browser** (#335): the Try doorplate page (`/demo/#csv`) takes a CSV file (UTF-8 or Latin-1; comma, semicolon, tab or pipe), lets you pick the address column or the line 1, line 2, city, state and ZIP columns, and returns the file with the `addr_` columns of `doorplate parse-file` added, parsed in a Web Worker by the same WebAssembly. Nothing is uploaded. 100,000 rows in 3.6 s in headless Chromium. Added cells that start with `=`, `+`, `-` or `@` get a leading apostrophe by default. Tests: `tools/docs/test_demo_csv.py` (the reader and writer under Node), `tools/docs/smoke_demo_csv.py` (a browser run).

- **A batch export in the browser build** (#335, `crates/doorplate-wasm`, no change to the library or its API): `parse_batch` parses many rows in one call and returns the columns of `doorplate parse-file`, for the CSV section of the demo page that follows. 100,000 invented-shape rows in 4.2 s in Node (42 us a row; 78 us a row through `parse` one call at a time).

### Changed

- **Half the time per parse of 0.4.1** (no output change; the entries below and the first performance round, #390 to #406, together): about 85,900 instructions per parse on the suite's `natural` mix against 157,500 for 0.4.1 and 171,600 for 0.5.0 (callgrind), and 15.6 us per parse against 31.1 (0.4.1) and 33.3 (0.5.0) on one pinned CPU, so 2.1 times the parses per second. From Python, `parse` on the golden-corpus inputs runs at 72,755 per second (0.4.1: 63,901), because the object work around a parse is not the parser. The method, the figures and the dead ends are on `docs/speed-and-size.md`; further leads are #418 (Later).

- **Two bytes before normalizing in the first-word tests** (#444, no output change): the first-word filters (special words, highways, directionals, states) reject a token by its first two bytes before it is normalized. -2.0% instructions per parse (1,752.8M to 1,718.3M over five passes of 4,000 inputs). Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **A level-phrase guard in `units`, and first-byte runs in the binary searches** (#442, no output change): `units` looks for a level word only when the last word of the line can end one, and each keyed table's filter holds where the run of keys for each first byte starts, so a lookup that passes the filter searches that run, not the whole table. -1.6% together (-0.7% and -0.9%). Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **Plain tokens skip the punctuation readings in `Piece::sub`** (#440, no output change): a token of ASCII letters and digits goes straight to the glue rules; six readings that need a hyphen, slash, period or colon are not tried. -6.3% instructions per parse. Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **`join` sized once, and first-word tests for `highway_at`** (#438, #439, no output change): `classify::join` reserves the summed length first, and `highway_at` (and the directional and state tables) try a run of more than one token only when some multi-word key starts with its first word. -4.4% together (-2.7% for `join`). Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **`zip_agrees` evaluated lazily in `last_line_in`** (#436, no output change): the ZIP-agreement check (a state lookup, a ZIP lookup and a place search per word run) is worked out only when the state is also a street suffix written after a street. -5.6% instructions per parse. Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **Anchors computed once per piece in the tokenizer** (#432, no output change): whether a later piece is a state or ZIP is tested once per piece instead of once per piece pair, which removes a loop that grew with the square of the piece count. -1.5% instructions per parse. Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **`highway_in` builds its key without `format!`** (#430, no output change): it normalizes once and pushes into one pre-sized `String`. -2.0% instructions per parse. Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **Faster glued-city search in the tokenizer** (#428, no output change): `glue_place` looks for a street-suffix cut whose right part starts a city first, and runs its two vetoes (the word ends a place begun earlier in the segment; the word is itself a city start) only when a cut exists. The vetoes could only turn the answer into no, and ran for every unknown word of five letters or more. 122,400 to 108,300 instructions per parse (-11.6%) on the suite's `natural` mix. Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **Bit filter for the place tables** (#425, no output change): `find_place` and `any_place`, which `place_key` calls for every city candidate, are behind the same kind of bit filter as the other keyed tables (#405), so a candidate that is not a place skips the binary search. 125,500 to 122,400 instructions per parse (-2.5%) on the suite's `natural` mix. Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **Faster keyed lookups on raw spellings** (#424, no output change): `state`, `unit`, `special`, `highway` and the military lookups first test the first two bytes of the spelling against the first two bytes of the table's keys (a 2 KB bit set per table, built with the filter), so a spelling that cannot be a key is rejected before it is normalized. 132,500 to 125,500 instructions per parse (-5.3%) on the suite's `natural` mix. Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **Release profile: fat LTO, one codegen unit** (#421, no output change): the library, CLI, wheel and WebAssembly module build with `lto = "fat"` and `codegen-units = 1`. 136,700 to 132,500 instructions per parse (-3.1%) on the suite's `natural` mix; the unstripped CLI binary 6.49 to 5.41 MB, the wheel 2.19 to 2.15 MB; the release build takes about 2.3 times as long (wheel 17 to 39 s). The WebAssembly module is not smaller or faster. Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **Fourteen redundant `Unparsed` marks and a duplicate warning removed from the tagger** (#409, no output change): a token no rule claims already ends as `Unparsed`, and `SecondLineSkipped` is also raised by `second_line_notes`. Found by the rule audit (#401, `docs/tools/rule-stats.md`). Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **Faster special-word search** (#406, no output change): a run of tokens is tried as a special word of two words or more only when its first token starts one in the table (a custom layer always tries). 18.5 to 17.4 us per parse on the suite's `natural` mix (about 6% more parses per second). Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **Faster lexicon lookups** (#400, no output change): each keyed table (suffixes, directionals, units, states, special words, highway prefixes, military) has a small bit filter, built on first use, that answers "not in the table" without the binary search; 83% of the lookups of a parse miss. The place-key words skip a second normalization. About 19% more parses per second than the commit before (18.4 against 21.8 us per parse on the suite's `natural` mix, one pinned CPU), which is 11% faster than 0.4.1. Keys, warnings and unit fields are identical to the `k4` cut over the seven key sources.

- **`main` reports `0.5.1-dev`** (#390): builds from `main` after 0.5.0 carry the next patch version with a `-dev` suffix instead of the last release, so a result or a key dump names the build it came from. `CONTRIBUTING.md` and `docs/backlog.md` no longer say there is no suffix between releases.

- **Faster tokenizer pass** (#390, no output change): `drop_unit_separators` tests for a `-` or `/` before it looks up the neighbouring words, which recovers about 4% of the parse speed lost between 0.4.1 and 0.5.0. Keys and warnings are identical to the `k4` cut over the seven key sources.

## [0.5.0] - 2026-10-31

### Added

- **Probe coverage check** (tooling only, no parser change): `probes.py --coverage` lists the open rule issues that have a probe, those excused with a reason (`NO_PROBE`: #11, #92, #213, #238, #345) and any with neither (exit status 1); the `repeated-line` probe (#236) now counts, in `probes.py` and in the `agg_probes` of a `run.py` run (it had no code before); a partial key is recognised for any key version (`k4n:`, `k4n:`), so the probe counts survive the `k4` cut. The report field `k3n` is now `partial_key`.

- **Probes for ten more open issues** (tooling only, no parser change): #244, #247, #351, #357, #358, #360, #362, #366, #367 and #375 join the backlog probes (`tools/harness/probes.py`), counted by `probes.py` over the records files and by `run.py` into `agg_probes`; the two on the city field (#357, #244) need the city and state, which `run.py` and `probes.py` now pass.

- **`non_us_address` warning** (#361, `version:O`, **no key change**): raised when the text the parser could not place ends in a country other than the United States (`Lyon 69001, France`; line 2 `Ajax, Ontario L1Z0E4, Canada` under a US city and state), or, with no state, when the country was read as the city. The text stays in `unparsed`; nothing is parsed in a foreign format. A US state name is never a country (`NEW MEXICO`), and a name that is also a surname (`FRANCE`, `JORDAN`, `CHINA`, ...) counts only with a digit in the text. 9,225 rows gain it in 36,920,703 rows of seven sources (NC voter 7,998, IRS 522, carrier census 498, NY corporations 204, Netsyms 2, amateur radio 1; NAD 0); no key or unit key changes, no other warning changes. Found in the NC voter review (21 of 150 cards were overseas mailing addresses).

- **Review tool: an `insufficient` verdict, "Not enough for a door"** (tooling only; key `i`): some valid address parts, but too much wrong or extra text to put together one coherent door, for example when a map lookup shows an address you could not reach from the row. Different from `junk` (no address), `noise` (cut off or mangled) and `unclear` (wrong, fix unknown).

- **`repeated_text` warning** (#236, `version:O`, **no key change**): raised when text that appears twice in the input is read once and the copy dropped: a line written twice (`812 ASHGROVE ST 812 ASHGROVE ST`, `PO BOX 7 PO BOX 7`), a cut-off copy of the address ahead of it, or the city, state or ZIP written again at the end of line 1. Not raised with `second_line_skipped`. Added to 38,422 of 36,920,703 rows of seven large sources (0.10%), no key changes. A repeat that is not dropped (the street name keeps the city, ZIP+4 in the ZIP field) has no warning yet and is the held `k4` rule.

### Changed

- **Speed and size:** `parse` is 8 to 12% slower than in 0.4.1 (the corpus inputs 63,901 to 56,114 per second, the suite's `parse_tokens` 39,244 to 35,951, `parse_many` on 4 threads 149,972 to 133,873): the 0.5.0 rules add tokenizer and tagger passes. The wheel is 2.1 MB (2.0 MB in 0.4.1). 0.5.x is to be performance-focused (#390). Accuracy on the benchmark suite rises (whole suite 92.3% to 93.4%, the `hard` stratum 54.6% to 61.8%); the geocode benchmark dev split falls 0.2 points (94.5% to 94.3%) because of #270, which joins a letter after the house number to the number ([`docs/benchmarks.md`](docs/benchmarks.md), "0.4.1 to 0.5.0"; #391).

- **The match key is `k4`** (keys changed: store the prefix, re-parse to re-key): the prefix is `k4:` (`k4n:` with no state or ZIP) and the segment layout is unchanged. The value of some keys changes because of the rules listed below, each marked "held for the `k4`" (the `k3` is retired; the library no longer produces it). Against the frozen `k3` keys of 0.4.0 (seven large sources, 36,920,703 rows, property-level key) **127,869 keys change (0.35%)**: NY corporations 47,314, carrier census 43,367, NC voter 15,411, amateur radio 7,174, IRS 5,771, Netsyms 4,935, NAD 3,897. The prefix itself is the only change to every other key: a build with the rules and the `k3` prefix and the cut build differ in 0 keys. The per-rule counts in the entries below were each measured against the build before the rule, so they do not add up to this figure. [`docs/key-format.md`](docs/key-format.md) has the version history.

- **A letter before the hyphen in a house number is part of the number** (#326, held for the `k4`): `53A-53 HOLLIS AVE`, `166A-166 OAK ST` and `53A-53A OAK ST` give one house number kept as written, as `12-34A` does; before, they had no house number and the number stayed in the street name. `53A-54` raises `multiple_addresses` like `12-34`. On the Boston SAM labels the house number differs on 0.06% of one-line records, before 0.31%. Across the seven large sources 211 keys change. `12A-34` (a #100 near miss) is now a number too.

- **Plain words after a street's common suffix are the attention line** (#374, held for the `k4`): `3908 INLAND AVE MARLOW`, `2440 DEMING WAY HALE AND PARTNERS` and `9740 219TH ST HARBOR EMS LLC` give the street without the trailing words, which become `attention` (a building word such as `TOWER` or `HALL` becomes the `building`); before, the words stayed in the street name, often with `possibly_truncated` and no suffix. Guards keep names that hold a suffix word (`BABSON PARK CUTOFF`, `AVENUE OF THE AMERICAS`, `TOTTEN AVE FORT TOTTEN`), `SO` and `NO` for south and north, and city or area words in one-line text. Across the seven large sources 12,911 keys change, 5,212 of them carrier census. The words are not always a recipient (a city or a unit word lands there too); the street key is the point.

- **`RUR` for `RURAL` and `HRC` for `HCR` are route words** (#306, held for the `k4`): `RUR RTE 3 BOX 84` and `RUR 3 BOX 84` are a rural route, `HRC 5 BOX 12M` a highway contract route; before, the text stayed in the street name with `missing_street_number`. A lone `R` is not a route word, and a house number first (`100 RUR RD`) is a street. Across the seven large sources 1,368 keys change, 1,361 of them carrier census.

- **A half or quarter written without its slash is a fraction** (#247, held for the `k4`): `31 1 2 ELM PLACE` is house number `31 1/2`, `4 3 4 MCKEAN STREET` is `4 3/4`, and `838 21 1 2 RD` is house number 838 on street `21 1/2 RD`; before, the digits were part of the street name (`1 2 ELM`). Only `1 2`, `1 4` and `3 4`, at the start of a line right after the house number or after a one to three digit whole number, with a plain word of two letters or more next. A unit designator or box word next (`5 1 2 STE 100`), a bare suffix (`12 1 2 ST`), a third number and a lone letter next (`10 1 2 N MAIN ST`, not reviewed) are unchanged. Across the seven large sources 7,701 keys change, 7,681 of them carrier census (7,045 halves, 318 three-quarters, 293 quarters).

- **A street type or spelled direction after a bare `#` is not a unit** (#362, held for the `k4`): `410 BILL LOHR RD # RD`, `100 OAK ST # NORTH` and a line 2 of `# DR` give no unit; before, the road word was the unit value, so `100 OAK RD # RD` and `100 OAK RD` had different unit-level keys. A word that is not a road word (`# REAR`), a single letter or two-letter direction (`# N`), a two-letter variant such as `CR` or `LP`, a unit designator before the `#` (`UNIT # NORTH`) and a road word followed by a number (`# RD 5`) are unchanged. The property key is unchanged except for 2 rows; across the seven large sources 4,800 unit-level keys change, 4,737 of them NC voter. A line 2 that was only `# DR` is now dropped with `second_line_skipped` (14 rows).

- **A spaced hyphen inside a unit is not a separator** (#309, held for the `k4`): `APT - 1` is unit `1` and `SUITE 12 - 340` is the one value `12-340`, on line 1 or line 2; before, the hyphen kept the unit in the street name or left it unplaced. An ordinal after the hyphen (`STE 4 - 6TH FLOOR`) and a unit number followed by a house number (`UNIT 2 - 7101 HORNE`) are unchanged. Across the seven large sources 742 rows change a key (386 the property key), 406 of them NY corporations.

- **A campus mailbox phrase with no street is a box** (#373, held for the `k4`): `CAMPUS BOX 4521 EASTMERE`, `NORTHFIELD BOX 3310`, `NORTHFIELD CPO #1234` and `HARTWELL STATION CB #2200` give the box key (`k4:P|3310|NC|zip`) with the school or station as `attention`, as `NORTHFIELD PO BOX 3310` already did; before, the whole phrase was the street name with `missing_street_number`. With a street on the next line the key is the street's and `dual_address` is raised. Across the seven large sources 8,817 keys change, 8,066 of them NC voter. A rural route (`RR 2 BOX 15`), a unit after a house number (`100 MAIN ST BOX 12`) and `PO BOX` are unchanged.

- **More registry stand-ins for a missing street are placeholders** (#273, held for the `k4`): `NO STREET ADDRESS`, `NO ST. ADD. STATED`, `NO ADDRESS ON FILE`, `ADDRESS UNKNOWN`, `NOT GIVEN`, `SAME AS ABOVE` and the other spellings in the ledger as a whole street line get the `placeholder` warning and key `None`, as `NO SITUS` already did; before, they were keyed as a street name. A street that contains one of the words (`NO NAME RD`, `1 UNKNOWN ST`) is unchanged. Across the seven large sources 2,464 keys change, 1,813 of them NY corporations. The custom layer can still add its own phrases.

- **Care-of text at the front is split from the address when a box or a bare unit ends the line** (#259, held for the `k4`): `C/O DANA QUILL PO BOX 3310` and `C/o Dana Quill BOX 3310` give the box with the name as `attention`, `C/O DANA QUILL 22 FERNHILL AVE 13` (or `3B`, `4TH FL`) gives the street; before, the whole line was the care-of text with key `None` and no warning. Across the seven large sources 1,903 keys change, 1,252 of them IRS. A name with a number and no suffix (`C/O DANA QUILL 22 FERNHILL`) and a name alone are unchanged.

- **A spelled-out house number before a singular suffix word is the house number** (#221, held for the `k4`): `ONE PARK AVE`, `ONE UNION SQ`, `TWO WALL ST` give house number 1 or 2, and `TWO WEST 47TH ST` and `ONE WEST ST` are read the same way; before, the number word stayed in the street name with `missing_street_number`. Plural suffix words (`SEVEN SPRINGS RD`), the numbered streets (`ONE MILE RD`, `FOUR CORNERS RD`) and lines with no suffix at the end (`ONE MARLOW TOWER`) are unchanged. Across the seven large sources 1,722 keys change, 1,469 of them NY corporations.

- **A digit-letter unit (`1A`, `5B`) after a street name with no suffix is the unit** (#324, held for the `k4`): `60 LARKMOOR 1A` is street `LARKMOOR`, unit `1A`; `60 LARKMOOR W 1A` keeps the `W` as the postdirectional. Before, the unit stayed in the street name with no warning. A plain number, a single letter and the `9-9` form are not changed, and neither are state routes (`NY 30A`), county route codes (`SCR 13C`) and grid numbers (`ECR 900N`). Across the seven large sources 1,722 keys change, 1,121 of them NY corporations.

- **A recipient name ahead of the house number is found when the line also has a unit, a highway route, an initial, `C O` or `DEPT`** (#281, held for the `k4`): `HARBOR STATION 2100 OAK ST RM 101`, `HARBOR STATION 2100 HWY 9 N`, `J SMITHERS 2100 OAK ST`, `C O HARBOR 2100 OAK ST` and `EXECUTIVE DEPT 2100 OAK ST` give the name as `attention` and read the number and street as usual; before they gave `missing_street_number` and the whole line as the street name. Across the seven large sources 3,136 keys change (3,100 gain a house number). Two initials in a row (`OLD U S 23`) are still not a name.

- **A dash or slash between a street suffix and a unit is a separator** (#308, held for the `k4`): `50 SALEM STREET-SUITE 303`, `202 WEST FORDHAM ROAD-UNIT #1` (a tight hyphen glued to a designator), `8 BARSTOW ROAD / APT 7L`, `101 N 6TH ST/ 36` (a slash), and `1435 BOGGS ROAD - 2624`, `7962 OLD GEORGETOWN ROAD - 3A` (a spaced hyphen then a bare number or digit-letter) read the street without the separator and the unit after it; before, the street name kept `STREET-SUITE 303`, `ROAD /` or `ROAD - 2624`. A slash before a PO Box (`570 W MAIN ST / PO BOX 120`) gives the street and the box (`dual_address`) without the slash in the name. Only when what follows is a unit designator, a box word, or a value with a digit that is not an ordinal; a slash between two streets (`MAIN ST/ELM ST`, `MAIN ST/1ST AVE`), a word after the hyphen (`RD - OAK TWP`, #341) and what already worked (a spaced hyphen then an ordinal floor or a standard designator, a tight hyphen on the number) are unchanged. 13,756 property-level keys and 13,889 unit-level keys change in 36,920,703 rows of seven sources (NY corporations 12,111 and 12,143, amateur radio 633 and 633, carrier census 553 and 553, IRS 244 and 245, NC voter 193 and 291, Netsyms 22 and 24; NAD 0); 1,212 rows lose `possibly_truncated`, 47 lose and 3 gain `unparsed_remainder`, 16 gain `dual_address`.

- **A phrase of two or more words written twice, the copy ending the line, is dropped** (#236, held for the `k4`): `260 KEARSING PKWY KEARSING PKWY` is street `KEARSING PKWY`; `867 MIDDLEBROOK AVE BLDG B STE 500 BLDG B STE 500` has the units once; `SNOWSHOE WAY UNIT 113 SNOWSHOE WAY` is the street and unit 113; `595 RING RD PMB 1009 PMB 1009` has the unit once. The phrase holds a street suffix, a unit designator or a digit, so a place name that comes twice stays (`208 TOTTEN AVE FORT TOTTEN`, one word), and both copies are in one comma segment. The warning is `repeated_text`. A street that shares a word with the city is not a repeat (the review found it a real name 8 times in 12). 7,423 rows gain `repeated_text` in 36,920,703 rows of seven sources; 1,466 property-level keys change (carrier census 1,000, Netsyms 280, NY corporations 106, amateur radio 41, IRS 34, NC voter 3, NAD 2) and 6,627 unit-level keys (carrier census 5,430, NY corporations 524, Netsyms 377, amateur radio 140, NC voter 75, IRS 64, NAD 17).

- **Words only on line 2 under a street are the attention line when they look like a firm or a person** (#350, **no key change**): `120 OAK BLVD` / `HARBOR & PINE PC`, `JANE ROE`, `FIRST BANK AND TRUST COMPANY` give `attention`; before they were `unparsed_remainder`. Two to four plain words, or up to seven with an `&` or a business word (`LLC`, `PC`, `ASSOCIATES`, `BANK`, `UNIVERSITY`...). Not a name, so the old result stays: a digit, a street suffix word (unless the line is marked as a firm and does not end in one), a unit designator or unit word (`STORE`, `AREA B`, `BARN`, `PRIMARY`), a government, lot, location or level word (`TOWNSHIP OF`, `VACANT PARCEL`, `CONCOURSE LEVEL`), a single word, a place name, or the street repeated. Field form only (`line2`), as for #303; `nm-006` changed from unparsed to attention. 2,999 rows lose `unparsed_remainder` in 36,920,703 rows of seven sources (NY corporations 1,338, Netsyms 733, NAD 449, NC voter 373, IRS 106; amateur radio and carrier census 0); no key changes, no unit key changes, no row gains the warning.

- **Words only on line 2 under a PO Box are the attention line** (#303, **no key change**): `PO BOX 1234` / `JANE ROE` and `PO BOX 12` / `ACME CORP` give `attention`; before they were `unparsed_remainder`. A street suffix word (`ELDER RD`) or a digit keeps the old result. 343 rows lose `unparsed_remainder` in 36,920,000 rows of seven sources (NC voter 168, NY corporations 120, IRS 55); no key changes.

### Changed (key-affecting, held for the `k4`)

- **A level word alone on a later line, a comma segment or right after the street's suffix is a unit** (#292): `GROUND`, `GROUND LEVEL/FLOOR/FLR` (the value `GROUND`), `MEZZANINE`, `GARAGE`, `CELLAR`, `GARDEN LEVEL` (the value `GARDEN`) are a unit with no type (`# GROUND` on the USPS line; Pub 28 has no designator for them); `LL` and `LOWER LEVEL` are `LOWR` (`LL` flagged `non_standard_abbreviation`); `LOBBY LEVEL` is `LBBY`. Before, line 2 `GROUND` or `LL` stayed in `unparsed_remainder`, and `61 OAK AVE GROUND` kept the suffix and the word in the street name. Never inside a street name (`CAMP GROUND RD`, `LL BEAN RD`, `GARAGE ST`, `LEVEL RD`); `LEVEL n`, `RM 308 SOUTH` and `ATC` are not read. 4,285 unit-level keys and 1,236 property-level keys change in 36,920,703 rows of seven sources (NY corporations 3,640 and 870, carrier census 239 and 195, NAD 180 and 0, IRS 177 and 145, Netsyms 21 and 14, amateur radio 16 and 11, NC voter 12 and 1); 5,313 rows lose `unparsed_remainder` and 36 gain it. The property-level changes are a street that had swallowed its suffix and the level word (`OAK AVE GROUND` becomes `OAK`, `AVE`).

- **A box first, then a street, is the box; `PMB` before a PO Box is its unit** (#302): `BOX 3310 FERNLEAF RD` is box `3310` with `FERNLEAF RD` left in `unparsed_remainder` (the same as `PO BOX 3310 FERNLEAF RD`); before, the street name was `BOX 3310 FERNLEAF` with `missing_street_number`. `PMB #31 PO BOX 2250` is box `2250` with unit `PMB 31` (before, one street name with a `%23` in the key). Only a `BOX` and number followed by words that end in a street suffix, with no digit or unit word among them; `BOX 12 MAIN ST APT 4` and `PMB 31 123 MAIN ST` are unchanged. 2,055 rows change in 36,920,703 rows of seven sources (carrier census 1,293, amateur radio 595, NY corporations 121, IRS 35, NC voter 11; Netsyms and NAD 0); every one becomes a box key, about 1,800 gain `unparsed_remainder` and 260 read a `PMB` unit.

- **`PO` or `P O` and a number that ends the line is a PO Box** (#305): `PO 5530`, `P O 214`, `P.O. 77` and `PO #9` give the box (`k4:P|5530|...`); before, the street name was `PO 5530` with `missing_street_number` (or `PO` with the number as a unit). Only when the number is all digits and nothing follows it; `PO RD 5`, `PO 12 MAIN ST` and `123 MAIN ST PO 55` are unchanged. 2,229 rows change in 36,920,703 rows of seven sources (carrier census 1,508, NC voter 403, NY corporations 269, amateur radio 27, IRS 22; Netsyms and NAD 0); every one becomes a box key, 44 of them had read the number as a unit.

- **`NO.9` and `NUM.9` read as the value, the number word counts with a second unit, and `PO BOX NO 12` is box 12** (#293, decided 2026-10-30: `NO.` before a unit value is a unit designator, which it already was after a suffix; no unit type is emitted, Pub 28 uses `#` for an unknown one): `1234 OAK AVE NO.9` is unit `9` (was `NO9`, while `APT.9` always worked); `1234 OAK AVE NO. 9` / `REAR` and `... NO 9 APT 4` read both units (the street name kept `AVE NO 9`); `PO BOX NO 12` and `PO BOX NO.12` are box `12` (was a street name, and box `NO12`). With no street suffix `NO` stays in the street name (north, numbered roads, a house-number prefix, the Spanish *número*). The marker branch is shared with `BOX` and `LOC`, which also now count with a second unit. 302 rows change in 36,920,703 rows of seven sources (NY corporations 163, carrier census 54, IRS 34, NC voter 31, amateur radio 19, NAD 1; Netsyms 0): 197 property-level keys and 298 unit-level keys.

- **A `#` right before a unit designator marks that unit** (#340): `410 ELM ST # APT-4`, `#APT-18` and `# APT 4` give the unit `APT` and its value; before, the `#` was read as a first unit with no number (`missing_unit_number`) and the real unit became the second unit. Only a `#` directly before a designator that has its value; `#4`, `APT #4`, `#APT4`, `PO BOX #12` and `APT 4 # B` are unchanged. 7,192 rows change in 36,920,703 rows of seven sources (NC voter 6,984, carrier census 123, NY corporations 82, amateur radio 3; IRS, Netsyms and NAD 0): 7,185 unit-level keys, and **52 property-level keys** (a street that had swallowed its suffix and unit into the name: NC voter 44, NY corporations 4, carrier census 3, amateur radio 1); 7,189 rows lose `missing_unit_number`.

- **`PO BOX` with no number at the end of a street line is left unparsed** (#301): `90 NE 5 AVE PO BOX` is the street `5 AVE` with `PO BOX` unparsed (`unparsed_remainder`); before, the street name was `5 AVE PO BOX` with no warning. 266 keys change in 36,920,000 rows of seven sources (carrier census 204, IRS 36, NY corporations 12, amateur radio 9, NC voter 5; NAD and Netsyms 0).

- **A bare `BOX` after a unit is the PO Box** (#300): `4920 W RIDGE ROAD STE 105 BOX 121` is street, unit `STE 105` and PO Box `121` with `dual_address`; before, the street name was `RIDGE ROAD STE 105 BOX 121` (`possibly_truncated`), or the box was lost. 356 keys change in 36,920,000 rows of seven sources (carrier census 250, IRS 46, amateur radio 33, NY corporations 22, NC voter 5; NAD and Netsyms 0).

- **`BOX` and a number after a street name with no suffix is a unit** (#299): `640 PINEWOOD BOX 18` and `6 ELMGROVE BOX 12` are the street and unit `18`/`12`; before, the street was `PINEWOOD BOX 18` with no warning (with a suffix it already worked, #128). Only with a house number and a digit value; `DUKE BOX 90123`, `RR1 BOX 5` and `100 BOX CANYON RD` are unchanged. 2,755 keys change in 36,920,000 rows of seven sources (carrier census 1,429, IRS 521, amateur radio 478, NY corporations 215, NC voter 112; NAD and Netsyms 0).

- **A PO Box or unit number equal to the ZIP is kept** (#260): `12 QUINCEWOOD AVE` / `PO BOX 12345` with ZIP `12345` is street plus box `12345` with `dual_address`; before, the number was dropped as a copy of the ZIP and `PO BOX` was left unplaced (`unparsed_remainder`), or in the street name. `APT 12345` likewise. Filed as warnings only; the measurement found keys change: 491 in 36,920,000 rows of seven sources (amateur radio 367, carrier census 100, NY corporations 16, NC voter 8; Netsyms, NAD, IRS 0), 106 of them rows that had no key.

- **A compass word and a street suffix is the street's name** (#325): `44 WEST AVE 2B`, `44 EAST ST 2` and `44 SOUTH ST 1R` are the street `WEST`, `EAST`, `SOUTH` with the suffix and the unit; before, the direction was the prefix and the suffix and unit made the name (`AVE 2B`). With the unit on line 2 (`44 WEST AVE` / `2B`) the unit is placed instead of left in `unparsed_remainder`. Only the spelled-out words and a value with a digit; `44 W MAPLE AVE 2B`, `100 N ST NW` and `147 SE AVENUE A` are unchanged. 1,066 keys change in 36,920,000 rows of seven sources (carrier census 609, amateur radio 190, NY corporations 104, IRS 86, NAD 77, NC voter and Netsyms 0).

- **A letter `A` to `D` after the house number is the number's suffix** (#270, decided 2026-10-29 from the NAD and NC voter labels): `46 A LINDEN AVE` is `46A LINDEN AVE` (the warning `ambiguous_number_letter` stays). Not before a single letter (an initial), a street suffix, a direction or a unit word; `E` to `Z` keep the street name. The number and its letter are one token, so `428 B SOUTH MAIN ST` is now `428B` in the output and the key too. 38,775 keys change in seven large sources (30,778 the new reading, 7,997 the glued spelling only) and 595 in the Texas file. Known cost: a street named for a person with an initial (`820 A PHILIP RANDOLPH BLVD`) reads `820A`.

- **A floor written as a number and the floor word is a unit** (#241, one part of it): `15 CEDAR STREET 3FL`, `18 ELM ST, 2FL`, `34 ELM ST 2FLOOR`, `61 OAK AVE 1FLR`, `18 ELM ST 2 FL` read the unit `FL` with its number; before, the number stayed in the street name or the floor had none (`missing_unit_number`). 8,717 keys change in seven large sources and 3 in the Texas file, almost all of them rows that had `missing_unit_number`. The other unit forms in #241 are not part of this change.

- **A nearly right ZIP is repaired** (#275, new warning `zip_repaired`): `NEWARK NJ 7102 -1234`, `NJ 7102` (the leading zero is restored in CT, MA, ME, NH, NJ, PR, RI, VT and VI) and `DALLAS TX 75001-5` (an extension under four digits is dropped) now place the city, state and ZIP; before, the whole last line stayed unplaced and the key had no state or ZIP. 633 of 211,009 Texas licensing rows and 308 of 36,920,703 rows of seven large sources change key, all from the `k4n:` form to a full key.

- **A name with commas ahead of the street is the attention line** (#268): `ACME HOLDINGS, INC.` / `318 EAST 41ST ST.` and `DANA QUILL, PRES.` / `318 EAST 41ST ST.` read the street from line 2 (the key was the organization name, with `missing_street_number`), and a name over a PO Box (`ACME, INC.` / `P.O. BOX 12`) reads the box. Up to three plain comma segments before the street or box.
- **Two units ahead of the street on line 1 are both units** (#276): `STE 410 RM 7`, `STE 330 AND STE 350`, `STE 95 #22` over `40 ELM ST`.
  `main` reports `0.5.0-dev` from here (the first held `k4` rule), so key dumps made between releases name their build (`key_diff.py` records the commit as well).
  Measured against the build before the change, row by row, on 36,920,000 rows of seven sources: 12,515 keys change, all of them rows that had `missing_street_number`; Netsyms and NAD 0. Stored `k4:` keys stay valid until the `k4` is cut.

## [0.4.1] - 2026-10-28

Tooling, documentation and extensibility, with **no key change** (the key format stays `k3`) and no parse-rule change: a custom
layer changes parsing only when one is loaded. Checked row by row against the frozen 0.4.0 keys on 36,920,000 rows of seven
sources: 0 keys and 0 warnings differ. Stored `k3:` keys stay valid.

### Added

- **Review tool: a stale parser is flagged** (#246, tooling only): `tools/review/server.py` warns at start-up and shows a banner when the WebAssembly parser build is older than the source it is built from (`--strict` refuses to start), and the page header shows the parser's library version and key prefix. The second review had used a build five days behind without a sign.

- **The custom layer, first part** (#3, additive, **no key change without a layer**): `CustomLayer::from_sources` (cargo feature
  `custom-layer`; the core takes the text of the files) loads your own spellings and word lists on top of the shipped tables:
  extra spellings of suffixes, unit designators, directionals, states, special words and highway prefixes; additions to the
  tagger's word lists (building, area, city head, non-recipient, numbered street, placeholder, country and place-prefix words); and
  state-scoped readings of a spelling. It is add-only: a spelling the shipped tables already have is a load error that names the file and
  entry, and every problem is listed. `ParseOptions::custom_layer` puts a layer on a `Parser`, and every parse reports it in
  `Diagnostics::custom_layer` (name, version, content fingerprint). A layer can change a key, so stored keys need a fixed layer
  ([`docs/key-format.md`](docs/key-format.md)). Parsing without a layer is unchanged: identical keys, USPS lines and warnings on
  100,000 sampled rows, and the same speed (about 108,000 parses per second on both). The layer also takes places (with their misspellings and county) and ZIPs (`places.tsv`, `zips.tsv`; a ZIP names its main and shared
  places, so the zip-city check and the state-from-ZIP rule use it). Parsing without a layer is unchanged on 100,000 sampled rows (same keys,
  USPS lines, last lines and warnings; the same speed). The command line (`--custom-layer DIR` on `parse`, `parse-file` and `corpus test`, `doorplate layer check DIR`, and `provenance.custom_layer` in the JSON) and Python (`load_layer`, `CustomLayer`, `custom_layer=` on `Parser` and every call and helper, `ParsedAddress.custom_layer`, `LayerError`) read a layer from a folder. Size: the `toml` parser and the loader add about 0.55 MB to the CLI binary (5.83 to 6.38 MB, unstripped) and about 0.24 MB to the Linux wheel (1.89 to 2.13 MB); the default Rust library build is unchanged (the feature is off by default).

- **A documentation site** (#107, phase 1, docs only): `mkdocs.yml`, `.readthedocs.yaml` and pinned `docs/requirements.txt` build the pages of `docs/` with MkDocs and the Material theme for Read the Docs; links from a page to a repository file are rewritten to GitHub in the site only (`tools/docs/links.py`), and a CI job builds the site with `--strict`.

- **Review tool: smaller helpers** (#222, tooling only): `]` and `[` move words of line 1 to the care-of line with a live re-parse; a correction left unchanged asks whether the parse was right (and the server refuses it unless confirmed); `l` opens span labeling, a `labeled` verdict that marks the parts of the one-line string; the page's helper functions are `tools/review/helpers.js`, tested under Node.

- **The Python and command-line reference** (#107, phase 2, docs only): `docs/python-api.md` is generated with `mkdocstrings` from the type stubs (`__init__.pyi` now has a docstring on every public function, class, method and property, taken from the Rust doc comments; the `Military` kinds were corrected to CPR, OPC, PSC, UPR and UNIT), so it describes `main` and needs no build of the extension; `docs/cli.md` lists the commands, options and exit codes. `pytest tools/docs` fails when a public name or a CLI option is missing from the pages. docs.rs builds the Rust API with all features.

- **Review tool v2: a comparison mode** (#132, tooling only): `tools/review/compare_sample.py` samples a real source, parses each row
  with doorplate and usaddress, and queues the disagreements (silent ones first, then give-ups, then a control) for a person to judge
  as doorplate right, usaddress right, both right or both wrong; the page shows both parses side by side, and `export.py --table`
  counts who was right by label pair. The v1 queue skips repeated inputs and has `--group coarse`.

- **Quieter harness scorers** (#112, tooling only): `label_score.py` treats a label's `EXT` post-modifier as the suffix, accepts a
  suffix inside the label's name when the type is empty, and counts a labeled unit that is not in the parsed text apart (NC pair
  score: suffix differences 3,000 to 1,292, name 2.33% to 2.05%, unit 0.58% to 0.39%); `--examples FILE` writes the
  disagreements (ids and values) to a local file under `local-data/`; `shapes_report.py` lists the input shapes behind `street`
  mismatches and counts `missing_street_number` rows that start with a number word (`ONE PENN PLAZA`).

- **`doorplate.compat`, a usaddress-shaped module** (#36, Python only, additive, no key or parse change): `import doorplate.compat as usaddress` gives `parse(s)`, `tag(s, tag_mapping=None)` and `RepeatedLabelError`, so a script that calls only those runs with one import changed. A token the parser did not place has the label `None`; a label in two runs is joined, and `tag(s, strict=True)` raises `RepeatedLabelError` (usaddress's attributes) the way usaddress does; blank input gives `[]` and `({}, "Ambiguous")`. Label compatibility, not identical output: [`docs/usaddress-compat.md`](docs/usaddress-compat.md) lists the differences and the decisions. Example: `examples/usaddress_migration.py`.

- **Faster `parse_column` and DuckDB columns** (#24, no key or parse change): `doorplate.pandas.parse_column`, `doorplate.polars.parse_column` and the one-line DuckDB functions build their columns in Rust (one list of strings per column, a thread per column, no Python object per row) instead of reading attributes off `parse_many`'s results. Values are identical (a test compares every column on the whole golden corpus). 100,000 addresses, 15 default columns: pandas 1.03 s to 0.83 s and Polars 0.86 s to 0.70 s on 4 CPUs (1.25x and 1.23x), DuckDB 0.79 s to 0.70 s; about 1.4x on 14 CPUs. No new dependency; a public Arrow result was not built ([`docs/benchmarks.md`](docs/benchmarks.md)). `parse_fields_many` is unchanged.

- **The custom layer, last part: the demo layer, the guide and the notebook section** (#3, documentation and examples only, no code change):
  `examples/layers/riverbend-demo` is a working layer for an invented county (two suffix spellings, a unit word, a directional, a
  trailing word, two places with misspellings and a shared ZIP), `examples/layers/template` is one to copy (one entry per table,
  options explained in comments), and [`docs/custom-layers.md`](docs/custom-layers.md) is now the customization guide: how to
  find the spellings worth adding, which file each symptom belongs in, and a ready prompt for an LLM that drafts a layer from a
  list of misparsed lines. The quickstart notebook has a "Your own spellings and places" section. Tests load both layers and keep
  the prompt in step with the loader.

- **`doorplate anonymize`, `doorplate::Anonymizer` and `doorplate.Anonymizer`** (#105, additive, no key change): rewrites
  address-like text so it can be shared, even text that does not parse. Digit runs become other digits of the same length,
  other words become invented words of the same length and case, and suffixes, directionals, unit designators, states, the
  city and the first three ZIP digits stay. The CLI takes stdin lines or named CSV columns (`--column`, `-o`, `--seed`),
  Python has `Anonymizer(seed)`, `anonymize_many` and `anonymize`, and each value is checked by parsing before and after
  (`faithful`). **Obfuscation that keeps the shape, not anonymity**: lexicon words and the city stay, so read the output
  before you share it. On 100,000 sampled street lines from each of nine local sources the parser reads 96.7% to 99.9%
  the same after the change (on line 2 of the eight sources that have one, 94.2% to 100%), and no digit run stays as it was except the single-digit fractions (`1/2`), which stay by design.

## [0.4.0] - 2026-10-25

### Changed

- **Faster, and a little more accurate where the rules went** (0.3.1 to 0.4.0, measured back to back on one machine; a
  summary is in [`docs/benchmarks.md`](docs/benchmarks.md#031-to-040)). Ordinary input is unchanged: the suite's `natural`
  stratum is 98.3% on both builds (the whole suite 92.2% to 92.3%, the `hand` stratum 92.3% to 94.3% from #78). Geocode dev goes from 94.4% to 94.5%, fields input from
  98.9% to 99.1%, unit numbers from 96.8% to 97.8%, and the share of wrong parses that raise a warning from 43.9% to
  54.7%. Python `parse` on the geocode addresses goes from 34,149 to 38,463 per second (+13%), `parse_tokens` +19%, and
  `parse_many` on four threads from 113,873 to 137,876 (+21%); one address in Rust takes 12.4 µs instead of 17.3 µs
  (a full one-line address, -28%). The CLI binary grows from 5.0 to 5.5 MB; the wheel stays 1.8 MB.
- **The key is now `k3`** (**breaking**: every stored key re-keys; store the prefix, re-parse to re-key). The segment layout
  is the same as `k2`; the prefix is `k3:` (`k3n:` with no state or ZIP), and the value of some keys changes because 0.4.0
  reads some inputs differently, each marked "held for the `k3`" below. Measured against the frozen `k2` keys of the
  foundation checkpoint (the prefix left out of the comparison) over 36,920,703 rows in seven large sources: **482,869 keys
  change (1.31%)**: NY corporations 331,765, Netsyms 56,947, carrier census 47,439, NC voter 17,971, IRS 16,987, amateur
  radio 7,758, NAD 4,002. The Queens house number (#109) is most of it (383,510 of the 482,869 when measured on its own,
  79%). Every other key keeps its value and changes only the prefix. A full Netsyms run on `main` (146,622,381 US rows) finished with no errors.
- **A lone directional on line 2 is a unit** (#170, **held for the `k3`**: 712 keys change): `123 MAIN ST` / `N` had the
  postdirectional `N` (`second_line_in_street`); NAD's labels say a unit for 88.8% of such rows (584 of 658). Now a lone
  directional of at most two letters on line 2, after a line 1 that already ends in its street suffix, is the unit `N`.
  Line 1 with no suffix, a postdirectional already there, or two words on line 2 are unchanged. Measured: 712 keys change in the seven large sources (NAD 524, NC voter mailing 147, NY corporations 41, others 0), each a street that loses a postdirectional and gains a unit, with `second_line_in_street` removed.
- **In Queens the key drops the hyphen of the house number** (#109, **held for the `k3`**: 383,510 keys change): `37-12 82ND
  ST` and `3712 82ND ST` were one building with two keys (14.6% of the hyphenated Queens addresses in a New York registry
  also appear without the hyphen). When the resolved place is in Queens, NY, a number of one to three digits, a hyphen, two
  digits and an optional letter (`37-12`, `37-12A`) keys without the hyphen, so both forms give `k3:S|3712||82ND|ST||NY|11354`.
  Elsewhere the hyphen stays (`20-22 W 45TH ST` in Manhattan is two numbers). `street_number` and the slug keep what was
  written. Measured: 383,510 keys change in the seven large sources (NY corporations 306,725, Netsyms 56,391, carrier census 14,785, NAD 3,355, amateur radio 1,269, IRS 847, NC voter 138), every one a New York key that loses the hyphen of its house number and nothing else; no warning changes.
- **`CR` is CIRCLE and `CTY HWY`, `CTY RD`, `CTY ROAD` are county roads in every state** (#108, **held for the `k3`**: 8,080 keys
  change): three readings that only Florida had, because that is where the evidence was first collected. `CR` after a
  street name was `CREEK` outside Florida; it is now `CIRCLE` (`12 BAYVIEW CR` is `BAYVIEW CIR`), still with
  `non_standard_abbreviation`, and `CR` before a route number stays `COUNTY ROAD`. `CTY HWY`, `CTY RD` and `CTY ROAD` before
  a route number are `COUNTY HIGHWAY` and `COUNTY ROAD` (a Minnesota `3709 CTY RD 214` was a street `CTY`, suffix `RD`,
  unit `214`, and the route number was lost); `CTY` alone stays `CITY`. The two Florida overrides are gone; `SR` stays
  Florida's. Measured: 8,080 keys change in the seven large sources (carrier census 6,801, amateur radio 852, IRS 177, NY corporations 147, NC voter 80, NAD 19, Netsyms 4): `CR` to `CIR` 3,149, `CTY RD` and `CTY ROAD` to `COUNTY ROAD` 3,939, `CTY HWY` to `COUNTY HIGHWAY` 992; nothing else changes.
- **Pre-split fields get the state's data for highways** (#110, **held for the `k3`**: 1,086 keys change): in Florida
  `22200 SR 60` was `STATE ROAD 60` on one line (`parse("22200 SR 60, LAKE WALES, FL 33898")`) but a street named `SR 60`
  through `parse_fields`, so one address had two keys; `CTY HWY` had the same gap. The highway pass now gets the state
  (from the state field, or the ZIP) before it reads line 1, as it does on one line. The suffix override (`CR` as `CIR`)
  already worked on both. All 1,086 changes are Florida highway readings.
- **A spaced letter after a rural route box number is part of the box** (#95, **held for the `k3`**: 4,824 keys change): `RR 2 BOX 45 A` and
  `HC 63 BOX 4 B` had the box `45` and `4` with the letter left unparsed (`unparsed_remainder`). Now the box is `45A` and
  `4B`, as the joined form `RR 2 BOX 45A` already was. One lone letter after a numeric box, on the same line; a PO Box is
  unchanged. Measured against the build before this rule: 4,824 keys change in the seven large sources (carrier census 4,283, amateur radio 457, IRS 54, NC voter 14, NY corporations 16, NAD 0, Netsyms 0), every one a rural route or highway contract key that gains a box letter.
- **A letter after a hyphenated house number is part of the number** (#100, **held for the `k3`**: 4,998 keys change): `12-34A MAIN ST` had no
  street number (`missing_street_number`, the number left in the street name `12-34A MAIN`). Now `12-34A` is the number, as
  `12-34` and `1234A` already were. One letter only; `12-34AB` and `12A-34` are unchanged, and `1204-1206A` is a number, not
  a range. Measured against the build before this rule: 4,998 keys change in the seven large sources (NY corporations 4,286, carrier census 560, amateur radio 84, IRS 44, Netsyms 16, NC voter 8, NAD 0), and `missing_street_number` is removed from every one.
- **`LOOP` after a street name is the suffix, and a number after it a unit** (#145, **held for the `k3`**: 518 keys change): `1305 MAPLE COVE
  LOOP 412` had the street name `MAPLE COVE LOOP 412` with no suffix, because `LOOP` is a highway word (`LOOP 410`) and a
  number after a highway word is its route. Now `LOOP` with a name before it is a suffix like `CIR` or `DR`, so the number
  is a bare unit (`MAPLE COVE`, `LOOP`, unit `412`). `LOOP 410` at the start of the street is still a route. Measured against the build before this rule: 518 keys change in the seven large sources (carrier census 269, amateur radio 72, IRS 69, NY corporations 78, NAD 16, Netsyms 9, NC voter 5), all of the shape name, `LOOP`, number.
- **`BAY` at the end of a street name is part of the name** (#144, **held for the `k3`**: 97 keys change): `1305 HERON BAY #
  2B` and `1305 HERON BAY 2B` had the street `HERON` and a unit `UNIT 2B`, because `BAY` is an observed unit
  designator (an industrial bay). Now `BAY` is a unit designator only after a street suffix (`MAIN ST BAY 4`), on a later
  line, after a `#`, or after a word with a digit; after a plain name it is part of the street (`HERON BAY`, with a bare
  unit `2B`). Measured against the build before this rule: 97 keys change in the seven large sources, 95 of them a
  street name that now ends in `BAY`, and `non_standard_abbreviation` is removed from those 97. NAD's labels agree (433
  of 462 rows have a street name ending in `BAY`).
- **A word before a trailing `CT`, `KY`, `MT` or `WY` is no longer cut in two** (#143, **held for the `k3`**: 15,725 keys
  change): in pre-split fields `1305 PINEBRIAR CT` had the street name `PINE BRIAR` (and `TRELLIS CT` had `TR ELLIS`,
  `STORCH CT` had `ST ORCHARD`), because the tokenizer took `CT` for Connecticut ending a city glued to the street. A state
  code that is also a street suffix now ends a glued city only when a ZIP of that state follows. Measured against the
  build before this rule: 15,725 keys change in the seven large sources (about 0.04% of rows, no warning changes), 15,713
  of them the same name without the cut; the 6 NAD rows match NAD's labels. `STHARTFORD CT 06103` still splits.
- **A department name is an attention line, not a unit** (#166, **held for the `k3`**: 31 keys change): on a later line or
  comma segment, two or more words with no digit ending in `DEPT` or `DEPARTMENT` (`MATH DEPT`, `HUMAN RESOURCES
  DEPARTMENT`) were a unit `DEPT` with no number and their words in `unparsed`. `DEPT 4`, a street named `FIRE DEPT RD`,
  a line that starts with a designator (`SUITE B ...`) and a department alone on line 1 are unchanged. Measured against
  the build before this rule: about 220 rows change (216 NY corporations, 2 IRS, 2 NAD; the IRS department lines mostly
  start with `%` and were already attention lines); `missing_unit_number` is removed from 218 rows and
  `unparsed_remainder` from 217; the 31 key changes are streets that had a department joined to them by a dash.
- **Misspelled PO BOX words are read as PO Boxes** (#165, **held for the `k3`**): `P O BX 1234`, `P BOX`, `POX`, `PO BOX BOX`,
  `P OBOX`, `PO OX`, `PO POX`, `POX BOX`, `PO OBX`, `POP BOX` and `P O OX` are forms of PO BOX (they were streets with
  `missing_street_number`), with no warning (as `POB`). Measured against the build before this rule: 869 keys change
  in the seven large sources (807 `S` to `P`; 52 street keys that no longer hold box words, now with `dual_address`;
  6 route and military boxes); `missing_street_number` is removed from 827 rows. This also fixes two unreleased
  readings: a recipient is no longer taken ahead of a box that starts the line (`FIRM CALLER 4410`, from #127), and a
  country-only street field with an attention line (`USA` / `% NAME`) is dropped again (from #130).
- **Lines with no street are no longer read as a street name** (#130, **held for the `k3`**: the key becomes `None`): a lone
  number (`4871`) is a house number with `missing_street_name` (it was the street name `4871`), a bare `PO BOX` or `PO`
  stays in `unparsed` (it was the street name `PO BOX`), and a street field that is only a country (`UNITED STATES`,
  `USA`) next to a city, state or ZIP field is dropped with `country_ignored` and `missing_street_name`. A line that is only an organization name is
  unchanged. Measured against the build before this rule: 9,555 keys in the seven large sources change, all to
  `None` (carrier census 6,064, IRS 2,236, NY corporations 710, amateur radio 283, NC voter 182, NAD 54, Netsyms 26);
  `missing_street_name` is added to 8,637 rows, `unparsed_remainder` to 914 and `country_ignored` to 5, and
  `missing_street_number` is removed from 9,555.
- **A floor written as an ordinal and `FL` is a floor when the state is `FL`** (#114, **held for the `k3`**: it changes the
  unit and the unit-level key): `123 MAIN ST 5TH FL` and `123 MAIN ST THIRD FL` with state `FL` are floor 5 and floor
  3; the repeated-state rule had dropped the `FL` and left `5TH` as a bare unit. The ordinal must follow a street suffix
  (`123 5TH FL` is the street `5TH`), and a plain number (`5 FL`) is unchanged. 82 rows of the large sources have the
  shape and 67 change; one key changes (of 37M rows). `THIRD FLOOR` (the second problem of the issue) was fixed with
  #129. The harness (`tools/harness`, schema version 8) now compares an ordinal by its number in the `street` check
  (`5TH` equals `5`), so a correct floor is no longer a false mismatch.
- **Spelled-out numbers are read as numbers** (#129, **key-affecting, held for the `k3`**): `ONE COMMERCE PLAZA`, `TWO
  BAYVIEW LANE 15TH FLOOR` and `ONE NORTH MAIN ST` have the house number 1 or 2 (a number word `ONE` to `TWENTY` at the
  start of a street line, when a name and a street suffix follow), `SUITE TWO` is suite 2, and `THIRD FLOOR` is floor 3.
  `ONE MILE RD`, `THREE FORKS RD`, `TWO RIVERS DR` and `FOUR CORNERS RD` stay streets (`[numbered_street]` in
  `data/special.toml`). `FLR` is an observed spelling of FLOOR (`non_standard_abbreviation`). Pub 28 does not say how a
  spelled-out number is written, so the data is the source (section 235 only covers numeric street names). Measured
  against the build before this rule, 26,132 keys change (16,808 NY service-of-process addresses, 4,148 other NY
  corporation rows, 2,740 carrier census, 2,091 IRS, 288 amateur radio, 57 NC voter); `missing_street_number` is removed
  from 18,500 rows, `unparsed_remainder` from 10,611 and `missing_unit_number` from 6,239, and
  `non_standard_abbreviation` is added to 11,738 (the `FLR` spelling).
- **Recipient text ahead of the address is the attention line, not part of the street** (#127, **key-affecting, held for the
  `k3`**): `C/O ACME CORP 20 QUINCEWOOD CT` (the attention line took the whole line and the street was empty),
  `CO ACME INC 120 QUINCEWOOD AVE` and `CO 612 QUINCEWOOD ST` (`CO` for `C/O`, not the county highway),
  `ACME FOUNDATION 500 BAYVIEW RD` (no marker) and `ACME CO PO BOX 12345` (a name ahead of a box) now keep their house
  number or box and put the words in `attention`. Measured against the frozen checkpoint keys, 13,547 keys change
  in the seven large sources (5,494 IRS, 4,091 NC voter mailing, 1,870 amateur radio, 1,193 carrier census, 895 NY
  corporations, 3 Netsyms, 1 NAD), and `missing_street_number` is removed from about 12,000 rows. A county-highway prefix, a unit designator, a route or box word, a
  directional, any digit, a single letter or a word such as `BLOCK`, `NO` or `URB` among the leading words leaves the
  line as before (`[non_recipient]` in `data/special.toml`). The Netsyms sample changes in 3 rows.
- **Units written as two numbers, with `BOX`, `NO`, `NUM` or `LOC`, cut off or twice stay out of the street name** (#128, **key-affecting,
  held for the `k3`**): `1200 QUINCEWOOD RD NW STE 180 417020` (unit `180 417020`), `2100 E BAYVIEW BLVD 250 3440`,
  `1500 QUINCEWOOD BLVD BOX 3300`, `2400 BAYVIEW PKWY NO 65`, `9900 N BAYVIEW PKWY E NUM 230` and `... LOC 12` (a unit with
  no type; Pub 28 lists none of these words as a designator, so this is the data's reading), `1300 ZEPHYRMILL AVE NW
  SUIT` and `... 15TH FLOO` (a cut-off designator is read, with `non_standard_abbreviation`), and `STE STE C` (one
  designator). `FLO` and `FLOO` are observed spellings of FLOOR. Measured against the frozen checkpoint keys: 18,020 keys
  change in the seven large sources (8,073 carrier census, 5,882 IRS, 1,950 amateur radio, 1,847 NY corporations,
  235 NC voter, 26 NAD, 7 Netsyms); `possibly_truncated` is removed from 3,312 rows, `unparsed_remainder` from 1,807 and
  `missing_unit_number` from 340, and `non_standard_abbreviation` is added to 653. A street named for the word
  (`12 BOX ST`, `123 FLOOR ST`) is unchanged; so is a single-letter floor (`18TH F`).
- **A care-of line after a street no longer swallows the unit or leaves a warning** (#126, **key-affecting, held for the `k3`**): in
  `12 OAK AVE STE 4` / `% 5 STAR GROUP` the number after the marker started a second address, so the name was left over
  and the unit stayed in the street name. Now a marker line after a street is the attention line when it holds a
  digit-led name (`% 5 STAR GROUP`, `% 4-H CLUB`), and a copy of the street line (`% 68 QUINCEWOOD ST`) is dropped
  with `second_line_skipped`. A bare number (`% 9`) and a second address (`% 4 BAYVIEW WEST A`) stay unparsed.
  Measured against the frozen checkpoint keys: 299 of 1,975,975 IRS rows and 1 of 9,038,491 carrier-census rows change
  key (the unit now parsed out of the street name), none in NAD, Netsyms, the amateur-radio list or the NY
  corporations; 966 IRS rows lose `unparsed_remainder` (117 of them gain `second_line_skipped`); the Netsyms sample is
  identical.
- **Faster parsing** (#156): the lexicon's multi-word lookups join the tokens once and slice, instead of building a
  new string for every candidate length. About 30% fewer allocations per parse and about 6% more addresses per second
  on the benchmark suite's mix. No output or key changes (0 differences against 0.3.1 over 37.0M rows).
- **Place lookups allocate nothing** (#148): the place key is built in one buffer, kept per thread for `place` and
  `is_place`, instead of a string per word and per expansion. A further 25% fewer allocations per parse (138 to 103)
  and about 4% more addresses per second. No output change (a test compares the new key with the old
  implementation on every place name, every suffix and 30,000 generated strings).
- **Cheaper table lookups** (#147): the binary search over a lexicon table compares the first byte inline before it calls
  `memcmp`, and the key normalization checks a string in one pass. About 17% more addresses per second on the benchmark
  suite's mix (43,000 to 50,300), with no output change (tests compare both with the previous behavior).

### Changed (breaking)

- **`parse_tokens` and `to_usaddress_tags` cut the input like `usaddress.tokenize`** (#78): `#` and `&` are tokens of
  their own (`#7-C` is `#` and `7-C,`), trailing `. , ; )` stay on the token (`Ct,Mabank,TX` is `Ct,`, `Mabank,`, `TX`), a
  lone comma gives no token, leading punctuation is dropped, and `&amp;` and `&#38;` are read as `&`. Before, the
  tokens were whitespace-delimited. Checked token for token against usaddress on its 8,108 test strings and the 56,835
  inputs of the benchmark suite. `tag()` and the labels are unchanged (99.3% identical dicts, as before). The parse and
  the keys do not change: only this output view. The benchmark suite scores these tokens by character span, so its
  figures move only where a different cut had cost a token: the `hand` stratum goes from 92.3% to 94.3% and the whole
  suite from 92.2% to 92.3% (`docs/benchmarks.md`).
- **The `Lexicons` predicates the tagger uses are crate-private** (#137): `is_country`, `is_building_word`,
  `is_area_word`, `is_city_head`, `is_placeholder`, `is_no_data_line`, `is_number_marker` and `place_key`. The typed
  lookups (`suffix`, `directional`, `unit`, `state`, `special`, `highway`, `military`, the place functions and the
  table iterators) stay public. Three word lists that were hard-coded in the tagger (the unit filler words, the
  unit-value joiners and the intersection connectors) are now behind `Lexicons`. No output or key changes.
- **Result types and growable enums are `#[non_exhaustive]`** (#135), so a later field or variant is not a break.
  Structs: `ParsedAddress`, `Diagnostics`, `SourceInfo`, `PlaceMatch`, `Highway`, `RuralRoute`, `MilitaryBox`,
  `ComponentSpan`, `UspsAddress`, `DisplayAddress`, `ResoAddress`, `UsaddressTag`: read their public fields as
  before, but they cannot be built with a struct literal or matched without `..` outside the crate. Enums:
  `AddressType`, `ParseError`, `OptionsError`, `MatchKind`, `PlaceKind`, `PlaceSource`, `StateKind`, `Special`: a
  `match` needs a `_` arm. `ParseOptions` too, with `ParseOptions::new()` and `.default_state(..)` in place of the
  struct literal. No output or key changes.
- **The reserved `confidence` field is removed** (#136): `Diagnostics::confidence` in Rust, `ParsedAddress.confidence`
  in Python and the `confidence` key of `to_dict()`. It was always `None`; named warnings are the signal for how far to
  trust a parse (#102). No other value and no key changes.
- **State data is built in** (#101). The `state-fl` Cargo feature is gone: the Florida data is always compiled in, as
  every folder under `crates/doorplate/data/states/` is. `data/packs/` is now `data/states/`, `pack.toml` is
  `state.toml`, `docs/packs/` is `docs/states/`, the corpus file `fl-pack.jsonl` is `fl-state.jsonl`, and
  `Lexicons::has_pack` is `Lexicons::has_state_data`. A test checks that every state folder has a corpus file
  (`tests/corpus/<st>-state.jsonl`). The parser's output and the keys do not change.

### Added

- **A municipality prefix before the city is read off for the place** (#68): `VILLAGE OF PINECREST`, `TOWN OF LONGBOAT KEY`,
  `CITY OF SUNRISE`, `TOWNSHIP OF` and `TWP OF` now give `place` the rest (source `variant`; a cut-off rest such as
  `VILLAGE OF PALM SPRI` is completed from the ZIP), in every state, where only Florida's per-name spellings did. The city
  stays as written and no key moves. A place whose name starts with the prefix (`CITY OF INDUSTRY`, CA) is the place as
  written. `BOROUGH OF` is not read (one row in 40M). The list is `[place_prefix]` in `data/special.toml`.
  Measured: 0 keys and 0 warnings changed (17.6M rows of four sources against the frozen checkpoint keys, and
  against the build before this rule); the Netsyms sample is identical. On the record files of ten sources 3,247 rows
  (1 in 12,000 of the 40M) now get a place: `CITY OF` 2,683 (TX 2,277, CA 326), `TOWN OF` 292, `VILLAGE OF` 245,
  `TWP OF` 18 and `TOWNSHIP OF` 9.

- **A warning for a county written as the city** (#113): `city_is_county` for `123 MAIN ST, HENNEPIN, MN 55401` (and
  `MIAMI DADE`, `BROWARD`, `COOK`), where the city is no place of the state but the name of one of its counties (with
  or without `COUNTY`), from the county names of the national place list. `place` stays empty and the city is kept as
  written; the key reads the street, state and ZIP, so no key moves. A name that is both a place and a county
  (`COOK`, MN) is a place and is not flagged. Measured against the frozen checkpoint keys: 0 keys changed in 12.7M rows
  (the amateur-radio list, the tax-exempt list and the carrier census); the warning is on 0.013% of the amateur-radio
  rows, 0.017% of the tax-exempt list, 0.024% of the carrier census, and 1 of 1,138,982 Netsyms sample rows.

- **A warning for a letter after the house number that was read into the street name** (#102): `ambiguous_number_letter`
  for `123 A MAIN ST` (street `A MAIN`), where the letter may be the number's suffix (`123A`). The reading is not changed
  and no key moves. It is not raised when the letter is stuck to the number, is a directional, is the whole street name
  or is the `U` of `U S ROUTE`.
- **`docs/warnings.md`: what each warning tells you** (#102), in two groups (look at these rows; informational), with
  the measured rate at which rows that carry each code disagree with labeled data (a 1M-row NAD sample, and the NC voter
  pair for the unit), and `label_score.py --by-warning` to regenerate it.

- **Three warnings for a second address line that is used or dropped without a component of its own** (#45):
  `second_line_skipped` (a copy of the end of line 1 or of the city, or a line of no-data markers, dropped),
  `second_line_in_street` (line 2 joined the street that line 1 began: a route, a suffix or a directional) and
  `second_line_building` (kept as the building name, which no emitter prints). They report what the parser already
  did; no component and no key changes. A row that has such a line now carries a warning where it had none, so a
  pipeline that treats "no warnings" as clean sees about 0.015% more rows flagged (the 21,825 of 146.6M that
  the Netsyms review counted).

- **The state data version in the output** (#7): `provenance.state_data_version` in the command-line JSON and in
  `to_dict()`, `ParsedAddress.state_data_version` in Python and `Diagnostics::state_data_version` in Rust,
  beside the library version. It is the `version` in the `state.toml` of the address's state (Florida's is
  `2026.10.5`), or `None` when the state has no curated data. `Lexicons::state_data_version(state)` is the lookup.
  An added field only: no existing value or key changes.

## [0.3.1] - 2026-10-22

A patch release: `doorplate --version`, the care-of line with a percent sign, and a quieter warning for Queens
house numbers. The key format stays `k2`, but **one correction changes the keys of some inputs** (the
second entry below): inputs with a `%` care-of line or `IN CARE OF` that 0.3.0 keyed wrongly. If you stored keys for
addresses like those, re-parse them; no other input's key changed (measured against the released 0.3.0 over
about 19 million rows from five sources).

- Provenance (issue #85): `doorplate --version` (and `-V`) prints the library version, `--help` (and `-h`) prints
  the usage and exits 0, and the JSON from `doorplate parse` and Python's `to_dict()` carry
  `provenance.library_version`. A new field in the output, not a change to any existing value or match key. The state data
  version (#7) will join the same `provenance` group.

- Parsing: an in-care-of line written with a percent sign (`% JOHN SMITH`, `%JOHN SMITH`) and `IN CARE OF NAME`
  are read as the attention line, in line 2 and in one-line input alike. Before, the `% NAME` text stayed
  in `unparsed` with an `unparsed_remainder` warning (64% of the rows of the IRS exempt-organization
  extract), and `IN` was left over from `IN CARE OF`.

  **Keys changed for these inputs.** In 0.3.0 the leftover text pushed the tail of line 1 (a unit, a floor)
  into the street name, so the street part of the key was wrong (`MAIN ST 5TH FL` instead of `MAIN`, `ST`); now it
  is right, so the key differs from 0.3.0's. Compared with the released 0.3.0 row by row: 172,455 of the
  1,975,975 IRS rows (8.7%), 799 of 5,929,426 NY corporation rows, 59 of 9,038,491 FMCSA rows and 18 of
  1,676,974 FCC rows get a different key, and every one has a `%` care-of marker or `IN CARE OF`; no key changed in
  the Netsyms sample (1,138,982 rows) or the Texas file (211,009). This is a one-off correction under `k2`, not a new
  key version (`docs/key-format.md`, "Version history"). Issue #97. An earlier version of this entry said keys do
  not change; that was wrong.

- Warnings: a hyphenated house number with a larger second part (`21-77 31ST ST`) no longer raises
  `multiple_addresses` when the place resolves to Queens County, New York, where the part before the
  hyphen is the cross street. Ranges elsewhere (`1204-1206 MAIN ST`, and in Manhattan) still warn. Only the
  warning changes; the number and the key do not (issue #99; the twin `2177 31ST ST` keys apart: #109).

- Documentation: a Disclaimer section in the four READMEs (provided as is, no warranty, use at your own
  risk, not a validator, not affiliated with the US Postal Service, RESO or DataMade).

- Planned for 0.4.0: the reserved `confidence` field, always `None`, is removed (issue #102). The
  roadmap now lists a table of how reliable each warning is and named warnings for known
  ambiguities in its place.

- For maintainers: `tools/review/` (issue #122) is a local page that shows the hard rows of a harness run to a person, records a verdict and a corrected string for each, and writes a shape-only export that may be shared. The wasm crate gained `parse_fields`, and `export.py --full` writes the answers in full text for the sources the owner clears in `local-data/review/full-ok.txt`, with name-bearing fields masked.

- For maintainers: the harness moved from `tools/netsyms/` to `tools/harness/` and reads any address source (`run.py --input`), with an ingest tool (`tools/ingest/`) that turns a source into one record format, `label_score.py` (scores the parse against labeled parts, or against another file's labels) and `shapes_report.py` (a ranked list of failure shapes). The run artifacts are schema version 4.

## [0.3.0] - 2026-10-19

Still an alpha. The match key moves to `k2`, and a batch of parsing
rules found by running the parser over about 146 million split US address rows, a second
national address source, nearly two million Florida licensee addresses and the geocode benchmark. On the
benchmark's `dev` split the whole-address score goes from 92.6% to 94.4% (usaddress: 88.1%);
speed and size are unchanged. A benchmark suite now ships in the repository.

### Changed: the match key is now `k2`

The prefix is `k2:` (and `k2n:` for a partial key). `k1` is retired: the library no longer
produces it and there is no migration tool. The segment layout is the same. The key is a function
of the parse, so keys of different versions never compare equal, and several inputs now parse
differently, which is why this is a new version. To re-key stored data, store the prefix with your
keys and parse the original addresses again. `docs/key-format.md` is the `k2` spec. The inputs
whose key (or other output) changes, each with its row in `docs/usps-pub28-notes.md`:

- **Units.** A pre-split second line of one to three short bare tokens (`2 5`, `4 G`, `B B5`) is a
  unit with no designator, and so are up to three such tokens after a `#`. A designator that always
  takes a value followed by two letters (`APT TD`) is a unit. Two units in one value
  (`UNIT 101/102`, `SUITE 3 & 4`) are one unit value, kept as written, and a business name after a
  whole unit (`UNIT 12 BLU SPA`) stays in `unparsed` instead of hiding the unit. A directional after
  a designator that does not always take a value is the street's postdirectional
  (`123 OCEAN FRONT W` is the name `OCEAN FRONT`, not unit `FRNT W`).
- **House numbers from split sources.** A fraction alone in line 2 (or opening it) joins the number
  (`123 MAIN ST` / `1/2` is `123 1/2`). A lone `N`, `S`, `E` or `W` and a number of three digits or
  more that open the line are one grid number (`N 10129` is `N10129`); a grid number takes one
  trailing letter (`E7608B`); a hyphen before a fraction is a space (`1174-1/2`). A comma right after
  a lone directional that follows the number is dropped (`3324 N, ANDREWS AVE`).
- **Placeholders.** A line 2 of no-data markers (`NONE`, `PA NONE`, `NULL`, `999999999 999999999`) is
  dropped instead of becoming a unit or leftover text, and `NULL` or a run of nines where the house
  number goes is dropped. A marker dropped from an otherwise usable address raises no `placeholder`
  warning (that warning removes the key).
- **Route numbers.** The key drops leading zeros from rural and highway route numbers (`RR 02` and
  `RR 2` share a key; `COUNTY ROAD 023` is `COUNTY ROAD 23`) and keeps them in box numbers. The USPS
  output writes the route as given.
- **The end of the street and the start of the city, one line with no commas.**
  Area words (`DOWNTOWN`, `UPTOWN`, `OLD`, `OLDE`, `CENTRAL`) before a known city belong to the
  city. Words that open a city name and are also suffixes (`LAKE`, `PARK`, `FOREST`, `FORT`, `PORT`,
  `MOUNT`, `VILLAGE`, and others) start the city after the street's own suffix
  (`123 MAIN ST LAKE QUINCEBROOK`). A spelled-out compass word before a known city is the street's
  postdirectional, and before an unknown town it opens the city. A lone directional that equals the
  first word of the city stays the postdirectional (`123 MAIN ST WEST` with city `WEST POINT`). A
  trailing suffix or directional equal to the state field is kept (`123 DEBBIE CT` with state `CT`).
- **Florida pack 2026.10.5** (`state-fl`): 26 more communities, 37 more spellings (abbreviations,
  misspellings, `VILLAGE OF` forms and the Miami-Dade district code) and 123 more observed
  (ZIP, place) pairs, from the Florida licensee files, by the pack's existing rules. `zip_city_mismatch`
  and "no place found" fire less often on Florida data.

Some inputs were looked at in this work and deliberately not changed, because the data does not say
which reading is right (a unit stuffed into the number field, `1120 -202`; a lone directional as the whole
of line 2) or a rule would break more than it fixes. Each is listed with its reason and its evidence in
`docs/usps-pub28-notes.md`, under "Left as it is on purpose", so it is not reopened without new evidence.

### Added

- A benchmark suite (`benchmarks/suite/v1/`, `python benchmarks/suite.py all`, issue #75): 19,586 labeled addresses
  (anonymized National Address Database rows, Census TIGER street names for the states NAD lacks, templates for PO
  boxes, routes, military and general delivery, and 1,000 hand-labeled shapes) scored for doorplate and usaddress
  under a fixed 4-CPU, 8 GB profile, with a doorplate-only track and a private twin that checks the public set was
  not tuned to. On its `natural` stratum doorplate gets 98.3% of whole addresses right and usaddress 96.1%; on the
  `hard` stratum, which holds both libraries' blind spots on purpose, 54.3% and 18.3%.
- `doorplate.duckdb` (extra: `pip install "doorplate[duckdb]"`): `register(con)` adds
  `doorplate_parse(text)` and `doorplate_parse_fields(line1, line2, city, state, zip)` to a
  DuckDB connection, returning a STRUCT of the chosen columns (Arrow UDFs, GIL released), and
  `parse_column(relation, column)` returns a lazy relation with the parsed columns added.
- For maintainers: a batch harness over the Netsyms address database (`tools/netsyms/`: `run.py`,
  `analyze.py`, `compare.py`, `nad_score.py`) and the National Address Database scorecard;
  `tools/compare/oneline_fl.py` and `city_diff.py`; `benchmarks/split_geocode_train.py`.

### Documentation

- The headline geocode-benchmark figure is the `dev` split (94.4% of whole addresses; the rules were
  first tuned against `test`, 96.7%), with 20% of `train` held out unread. All figures in
  `docs/benchmarks.md` and the READMEs are rerun.
- `docs/data-policy.md` (what data may be used and committed, and how Netsyms, the National Address
  Database and the Florida licensee files were used), `AGENTS.md`, `SECURITY.md`,
  `CODE_OF_CONDUCT.md`; `CONTRIBUTING.md` has a "Releasing" section.

## [0.2.0] - 2026-10-18

Still an alpha. New API and docs; no change to the `k1` key or to what any input
parses to.

### Added

- Display and long forms: `ParsedAddress::to_display()` (`123 N Main St Apt 4`) and
  `to_long()` (`123 North Main Street Apartment 4`), returning `DisplayAddress`; in
  Python `to_display()` and `to_long()`; in the CLI `--display` and `--long`. Neither
  is a Pub 28 form (use `to_usps()` for mail).
- `Parser::parse_fields_many` (parallel with the `rayon` feature) and, in Python,
  `parse_fields_many(line1=, line2=, city=, state=, zip=, default_state=None)` and
  `Parser.parse_fields_many`: a batch call for pre-split columns, GIL released.

### Changed

- Faster lexicon lookups (no allocation for tokens that are already keys): about 15%
  less time on the 30,622-address geocode benchmark. Output is unchanged.

### Documentation

- Each crates.io package now has its own README (`crates/doorplate/README.md`,
  `crates/doorplate-cli/README.md`) instead of the repository README.
- Fuzzing: `tools/fuzz/long_run.sh` runs both fuzz targets unattended for a set time.
  A 5-hour run of `parse` and `parse_fields` (about 194 and 177 million inputs) found
  no crashes, timeouts or out-of-memory kills.

## [0.1.0] - 2026-10-18

The first release. It is an alpha: keys are likely to get new versions as the parser
improves (store the `k1:` prefix with your keys and plan to re-key), and accuracy and
speed are measurements on a few datasets, not guarantees. If it parses your data badly,
please open an issue; see `CONTRIBUTING.md` for sharing messy data, anonymized if needed.

### Parsing

- Parses a US address written as one line, or as separate fields (`line1`, `line2`,
  city, state, ZIP), into components with their positions in the original text:
  street number, pre- and postdirectional, street name, suffix, up to two units, city,
  state, ZIP and ZIP+4.
- Reads the less common shapes: PO boxes, rural and highway contract routes, highway
  street names (`COUNTY ROAD 23`, `KY STATE HIGHWAY 625`), military and Department of
  State lines (`APO AE`), general delivery, dual addresses (street and PO box),
  attention lines and building names.
- Handles messy input: glued tokens (`101BRADDOCK LN`, `APT.1285`, `178ST`), cities run
  into the street, cut-off cities, placeholder text (`NO SITUS`), lines cut at about
  30 characters, copies of the address or city, a trailing `USA`, and intersections
  (reported, not keyed).
- Never panics on input. Every parse returns a `ParsedAddress` with diagnostics; only
  input with no address text is an error.
- `default_state` hint: looks a city up in the hinted state when the input names no
  state; never fills `state`.

### Output

- **USPS Publication 28** lines (`to_usps`, `to_usps_wrapped`, `lines`), checked
  against the published tables and the Appendix F examples.
- **RESO Data Dictionary 2.0** address fields (`to_reso`).
- A versioned **canonical match key** (`k1:`), at property or unit level, and a
  URL-safe **slug**.
- usaddress-compatible output: `to_usaddress_tags`, `tag` (joined by label) and
  `address_type`, with the label mapping documented.
- **Diagnostics**: 22 warning codes with stable names, the unparsed remainder, byte
  spans, and the library version. `confidence` is reserved and always `None`.

### Place data

- A national place list for the 50 states, DC and Puerto Rico (50,375 places, 41,154
  ZIPs; Census Gazetteer and GeoNames) finds the city on a line with no commas, tells
  a street from a city before a ZIP, and completes a cut-off city.
- A curated Florida pack adds Florida's place names, spellings, ZIP places and state
  readings (`CR` is CIRCLE, `SR` is STATE ROAD), with the `zip_city_mismatch` warning.
- `place` reports the place a city stands for beside the city, which keeps what the
  input said.

### Interfaces

- **Rust:** the `doorplate` library with no runtime dependencies (features `rayon`,
  `corpus`, `places-us`, `state-fl`) and `Parser::parse`, `parse_fields`, `parse_many`.
- **Python:** the `doorplate` package (abi3 wheels for Python 3.10 and later on Linux,
  macOS and Windows): `parse`, `parse_fields`, `parse_many` (parallel, GIL released),
  `tag`, `parse_tokens`, `address_type`, a typed read-only `ParsedAddress`, and
  `doorplate.pandas.parse_column` and `doorplate.polars.parse_column` helpers.
- **Command line:** `doorplate parse`, `parse-file` (CSV in, CSV out) and
  `corpus test`.
- `examples/`: a notebook tour, Polars and pandas pipelines and sample files.

### Quality

- A golden corpus of 437 cases, with key, slug, USPS and RESO expectations written
  from the specifications by an independent script; property tests; fuzz targets;
  a score floor on usaddress's labeled test files.
- `tools/pub28/verify.py` compares the tables with the live Pub 28 pages.
- `benchmarks/` and `docs/benchmarks.md`: 96.4% of whole addresses right on a public
  30,622-address geocoding benchmark (usaddress: 88.2%); about 21 µs per address from
  Python; a 1.7 MB wheel.

### Not in this release

- Address validation or deliverability, geocoding, address correction and international
  addresses (not planned).
- A confidence score (`confidence` is always `None`) and a user-extensible layer of
  aliases and places: planned, and both depend on more real, messy data. See
  `docs/roadmap.md`.
