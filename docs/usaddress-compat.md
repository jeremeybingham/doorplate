# usaddress compatibility

[usaddress](https://github.com/datamade/usaddress) is a Python library that
labels each token of an address with a statistical model. `doorplate` does
something similar and something different: it parses with rules and a place list,
and also standardizes (Pub 28, RESO), builds a key and a slug, and reports
diagnostics. This page is for people who already use usaddress, or who want to
compare the two. Accuracy and speed numbers are in
[`benchmarks.md`](benchmarks.md); the fair comparison is the benchmark suite
([`benchmark-suite.md`](benchmark-suite.md)), which scores both libraries on the
same labeled addresses.

## A drop-in module

```python
import doorplate.compat as usaddress    # was: import usaddress
```

`doorplate.compat` (Python) has `parse(s)`, `tag(s, tag_mapping=None)` and `RepeatedLabelError`, so a script that only calls
those runs with the one import changed ([`examples/usaddress_migration.py`](../examples/usaddress_migration.py)). Decisions
(issue #36), and where it differs from usaddress:

| | usaddress | `doorplate.compat` |
|---|---|---|
| `parse(s)` | a label for every token | `parse_tokens`: a token the parser did not place has the label `None` (code that indexes a dict by label or calls a string method on it needs a guard) |
| `tag(s)` | `OrderedDict` and `Street Address`, `PO Box`, `Ambiguous` or `Intersection` | the same shape; never `Intersection` (intersections are not modeled: the second street goes to `unparsed`, and `doorplate.parse` raises `intersection_detected`) |
| A label in two runs | raises `RepeatedLabelError` | joins the runs; `tag(s, strict=True)` raises `RepeatedLabelError` (`original_string`, `parsed_string`, `message`, and `repeated_label(s)`), so existing `try/except` keeps its meaning when asked. On the 8,108 in-scope strings of usaddress's test files usaddress raises on 5 and doorplate on none of them (it labels those differently); the reverse never happens |
| A unit written twice (`123 B ELM ST B`, `STE 5` and `SUITE 5` on two lines) | no special case | `parse_tokens` labels both copies as the unit; `tag` shows the unit once, so it is not a repeated label (the parse warns `repeated_text`) |
| `tag_mapping` | renames labels | the same; two labels sent to one name are joined when neighbours and a repeat otherwise |
| Blank input | `[]` and `({}, "Ambiguous")` | the same (the top-level `parse_tokens` and `tag` raise `ParseError`) |
| `tokenize`, `TAGGER`, `LABELS`, training | present | not provided: there is no model |
| Extras | | keyword-only `default_state` and `custom_layer` |

The name is `doorplate.compat`, not `doorplate.usaddress`: a module called `usaddress` inside the package would be easy to
confuse with the real one. Python only; the CLI has `doorplate parse --usaddress` and `--tag`. It is label compatibility, not
identical output: doorplate is rules plus data, and a different parser disagrees at the edges (see "What differs" below).
`tests/test_compat.py` checks the module alone and `tests/test_usaddress_compat.py` compares it with usaddress when installed.

## Output in usaddress's shape

The labels are usaddress's, so a pipeline built on them keeps working:

| usaddress | doorplate: Rust and CLI | Python |
|---|---|---|
| `usaddress.parse(s)`: `[(token, label)]` | `a.to_usaddress_tags()`; `doorplate parse --usaddress` | `parse_tokens(s)` (JavaScript: `dp.parseTokens(s)`) |
| `usaddress.tag(s)`: `(dict, type)` | `a.tag()` and `a.tag().usaddress_type()`; `doorplate parse --tag` | `tag(s)` (JavaScript: `dp.tag(s)`) |
| `RepeatedLabelError` | not raised: the runs are joined and `tag().repeated_labels()` lists the labels | `parse(s).repeated_labels()` |
| `Street Address`, `PO Box`, `Ambiguous` | `a.address_type()` is finer (`Street`, `PoBox`, `RuralRoute`, `Military`, `GeneralDelivery`, `Dual`, `Unknown`); `usaddress_type()` gives the three by usaddress's own rule | `parse(s).address_type()`; `tag(s)` returns the three |
| Retrain to fix a misparse | no model to retrain; report the input so the shipped tables or rules are fixed | the same |

What differs:

- Tokens the parser could not place have no label and are left out of `tag()`;
  `unparsed` and a warning report them (usaddress labels every token).
- `parse_tokens` cuts the input into the same tokens as `usaddress.parse` (since 0.4.0,
  [issue 78](https://github.com/jeremeybingham/doorplate/issues/78)): `#` and `&` are
  tokens of their own, trailing `. , ; )` stay on the token (`Ct,`), a lone comma is no
  token, leading punctuation such as a `-` is dropped, and `&amp;` and `&#38;` are read as
  `&`. It was checked token for token against `usaddress.tokenize` on the 8,108 strings of
  usaddress's own test files and the 56,835 inputs of the benchmark suite (no difference).
  One difference is left: pre-split fields are tokenized one field at a time, so the commas
  that would sit between the fields are not there. The scripts below still compare by
  character span, which does not depend on the cut.
- A one-letter house-number prefix written apart from the number (`E 7379 OAK HOLLOW RD`, the
  Wisconsin form) is `AddressNumberPrefix` and the number is `AddressNumber`, as in usaddress
  (#651). The parse itself holds them as one number (`street_number` is `E7379`, and so is the
  key); only the label differs. The same prefix glued to the number (`E7379`) is one token and
  stays `AddressNumber`. The grid form (`N45 W2210`, #311) is one `street_number` here and two `AddressNumber` tokens in usaddress's labels. A lone letter before a number
  that is not read as its prefix (#312) are not covered.
- usaddress's `AddressNumberSuffix` (`214 B`) and number ranges (`5240;5220`) are
  kept in `AddressNumber` or left out. Its intersection, landmark, `CornerOf`,
  country, recipient and `NotAddress` labels are not modeled: that text goes to
  `unparsed`. A trailing `USA`, `US` or `UNITED STATES` is ignored with
  `country_ignored` (the fields are right; only the token has no label), and an
  intersection raises `intersection_detected`.
- A highway's route is `StreetName` and its prefix and state are
  `StreetNamePreType`, as in usaddress. A rural, highway contract or military line
  uses the `USPSBoxGroup*` and `USPSBox*` labels. usaddress labels the same lines
  differently: `PSC 1650 BOX 10` is `SubaddressType` and `SubaddressIdentifier` there,
  `UNIT 2050 BOX 4190` is `OccupancyType` and `OccupancyIdentifier`, and
  `GENERAL DELIVERY` is `LandmarkName` (here, `USPSBoxType`). `CMR` boxes, an older
  type the current Pub 28 does not list, are not read as military here
  ([issue 77](https://github.com/jeremeybingham/doorplate/issues/77)).
- Not in usaddress: `default_state` (a state hint for input with no state), the
  Pub 28 and RESO output, the match key and slug, byte spans, `place` and warnings.

## Label mapping

| doorplate | usaddress label |
|---|---|
| street number | `AddressNumber` |
| predirectional, postdirectional | `StreetNamePreDirectional`, `StreetNamePostDirectional` |
| street name | `StreetName` |
| suffix | `StreetNamePostType` |
| highway: state and prefix; route | `StreetNamePreType`; `StreetName` |
| unit designator, value (both units) | `OccupancyType`, `OccupancyIdentifier` |
| PO Box word, number | `USPSBoxType`, `USPSBoxID` |
| rural, highway contract or military line: kind, number, BOX, box number | `USPSBoxGroupType`, `USPSBoxGroupID`, `USPSBoxType`, `USPSBoxID` |
| general delivery | `USPSBoxType` |
| city, APO/FPO/DPO | `PlaceName` |
| state | `StateName` |
| ZIP, ZIP+4 | `ZipCode` |
| attention line | `Recipient` |
| building name | `BuildingName` |
| Puerto Rico urbanization (#318; the `URB` word has no label) | `LandmarkName` |
| unparsed text, skipped copies | no label |

A `#` takes the label of the token after it, as usaddress's data does (`# 234` is
two `OccupancyIdentifier` tokens).

### Label conventions

A few words are labelled differently by the reference sets, and doorplate follows one reading for each. These are decisions, not parse errors.

- **A letter A to D after a house number** (`123 B ELM ST`) is read three ways. The geocode reference data keeps the letter in the street name. usaddress, fastaddress and suite v1 put it in the house number (#270). doorplate puts it in the unit (#487): `123 B ELM ST` is number 123 with unit B. The owner decided #487 on reviewed cards (88% of them read it as a unit). Split street names in the geocode data (`318 D ELBERT LN` for DELBERT) are benchmark noise; see [benchmarks](benchmarks.md).
- **A letter A to D stuck to the house number** (`123B ELM ST`) stays in the house number, as in usaddress (the number `123B`), so it differs from the spaced form (a unit); doorplate adds the warning `glued_number_letter` (#653, #655).
- **A compass word that starts a listed city** (`S ELGIN`) stays in the city, not the pre-direction.
- **A building name after the street** (`123 MAPLE ST BUILDING 4`) is a `BLDG` unit, labelled `BuildingName` by usaddress.
- **`EXT` and `BUS` after a street name** (`123 MAPLE ST EXT`) stay in the street.

The benchmark suite scores the letter-after-number reading as a convention in its v2 (see [benchmark suite](benchmark-suite.md)); v1 is frozen.

## Feature comparison

| Area | usaddress | doorplate |
|---|---|---|
| Install and call | `pip install`; `parse`, `tag` | Rust crate, CLI and a Python package (`parse`, `parse_fields`, `parse_many`, `parse_fields_many`, `tag`, `parse_tokens`); abi3 wheels for Linux, macOS and Windows |
| Token labels | `parse()` | `to_usaddress_tags()`; `parse_tokens()` in Python |
| Joined components and type | `tag()` returns a dict and `Street Address` / `PO Box` / `Ambiguous`; raises `RepeatedLabelError` | `tag()`, `address_type()`; a repeated label is reported, not an error |
| Input forms | One string | One string or fields (`line1`, `line2`, city, state, ZIP) |
| Default state | None | `default_state` hint, `--default-state` |
| Normalized output | None (see `usaddress-scourgify`) | USPS Pub 28, RESO, key, slug |
| Diagnostics and spans | None (CRF marginals only) | Warnings, unparsed text, byte spans, `place` |
| Rare address shapes | Basic | Rural and highway routes, military, general delivery, dual, second unit |
| Customization | Retrain with parserator on your own labels | Fixed at compile time |
| Intersections, landmarks, `CornerOf`, country, recipient names | Labeled | Not modeled; text goes to `unparsed`. A trailing country is ignored with `country_ignored` and an intersection raises `intersection_detected` |
| Display casing, long form | Keeps input case | `to_usps()` is uppercase (Pub 28); `to_display()` is mixed case and `to_long()` spells words out, for showing an address to a person (neither is a Pub 28 form) |
| Batch and dataframes | Loop yourself | `parse_many` and `parse_fields_many` (parallel; GIL released in Python); `doorplate.pandas.parse_column`, `doorplate.polars.parse_column` and the DuckDB functions `doorplate_parse` and `doorplate_parse_fields` (optional extras); `doorplate parse-file` for CSV files |

## How the two are compared

The headline comparison, with libpostal as well, is the parser showdown ([`benchmarks.md`](benchmarks.md#the-parser-showdown)):
doorplate 92.0, usaddress 84.9 on its Parser Score (v0.2.0 run, 2026-11-30, doorplate 0.7.3, which parses as 0.7.0), and
too close to tell apart on ordinary public address lines. This
section is how this repository's own tools compare the two.

`tools/compare/compare_usaddress.py` runs both parsers on the same strings and
scores them by the same rules; `benchmarks/suite.py` (the benchmark suite) uses the
same rules on its own labeled addresses. `doorplate` produces usaddress's labels with
`doorplate parse --usaddress`, built from the component spans without re-parsing.

```sh
cargo build --release -p doorplate-cli
python tools/compare/compare_usaddress.py --out report.md gold tests/external/usaddress/*.xml
python tools/compare/compare_usaddress.py --out report.md raw data.csv --column address \
    [--line2 C --city C --state C --zip C] [--no-header]
python tools/compare/compare_usaddress.py --out tag-report.md tag tests/external/usaddress/*.xml
```

`--out` goes before the mode. `gold` scores labeled files, `raw` reports agreement on
unlabeled data, and `tag` compares the joined dicts of `tag()` with `usaddress.tag()`
and the address types.
usaddress's labeled test files are vendored in `tests/external/usaddress/` (MIT).

### Scoring rules

- Tokens are compared one by one, found by character span in the input (so a
  different cut, such as `#4` against `#` and `4`, does not misalign the rest); tokens
  with no letter or digit (`-`, `&`) are not scored.
- **Out of scope:** addresses whose gold labels include `Recipient`,
  `LandmarkName`, `CornerOf`, `IntersectionSeparator`, `NotAddress`,
  `CountryName`, `SubaddressType`, `SubaddressIdentifier` or `StreetNamePreModifier`
  are left out; this parser does not model them. (`AddressNumberPrefix` was on this
  list until #651; it is emitted now, so those records are scored.)
- **Same thing, different label:** `AddressNumberSuffix` counts as `AddressNumber`
  on both sides. In raw mode, usaddress's `SubaddressType` and `SubaddressIdentifier`
  count as `OccupancyType` and `OccupancyIdentifier`.
- **Coarse score:** the five street-part labels fold into `StreetName`.
  `us50_test_tagged.xml` labels a whole street as `StreetName` (`Mendenhall Mall
  Road,`), so only the coarse score means anything there. The fine score is
  reported too.
- **Training overlap:** addresses listed in `tests/external/usaddress/in_training.txt`
  (made by `tools/compare/training_overlap.py`) are reported apart.
- **The benchmark suite** reports two headline figures for each library instead of
  leaving addresses out: *shared labels* (the addresses whose gold labels both libraries
  model, the out-of-scope rule above) and *all records* (nothing left out, so a label only
  one library models counts as wrong for the other). A gold `CountryName` that doorplate
  drops on purpose, with `country_ignored`, counts as handled for doorplate. Details:
  [`benchmark-suite.md`](benchmark-suite.md), "Scoring".

### Why usaddress's own tests are not a contest

usaddress's CI asserts the labels in its test files on every release, and its
comments say new formats go in both training and test data. So it scores about
100% on them even where an address is not in its training files. Those numbers
say how close doorplate comes to usaddress's behavior, not which is more
accurate. A blind comparison needs labels neither parser has seen: the benchmark
suite ([`benchmark-suite.md`](benchmark-suite.md)) is built for that, and
[`benchmarks.md`](benchmarks.md) also uses a public geocoding benchmark.

### How closely `tag()` agrees

On the 8,103 usaddress test strings that use only modeled labels (0.7.3, which parses as 0.7.0; 2026-11-30), the joined `tag()`
dicts are identical on 99.2% and the address type on 99.9%. The differences are boundary choices (see the label conventions above) and labels doorplate does not
model. Rerun the `tag` mode after a parser change; it prints every label that differs.
