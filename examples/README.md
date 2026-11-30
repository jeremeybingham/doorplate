# Examples

Runnable examples of the Python package and the `doorplate` CLI. Every address in `data/` is invented.

| File | Shows |
|---|---|
| [`quickstart.ipynb`](quickstart.ipynb) | A tour: `parse`, the USPS and RESO forms, the display and long forms (`to_display`, `to_long`; not Pub 28), keys and slugs, messy lines and warnings, the rare shapes (PO box, rural and highway routes, military, general delivery, a second unit), place data, `default_state`, `parse_fields`, `parse_many`, `parse_fields_many`, then pandas, Polars (review rows, group by key, split columns) and DuckDB (SQL on a CSV, `parse_column`), usaddress-style labels, and the CLI on a file |
| [`crates/doorplate/examples/quickstart.rs`](../crates/doorplate/examples/quickstart.rs) | The same in Rust: the output forms, `parse_fields_many` and `parse_many`. Run with `cargo run -p doorplate --example quickstart` |
| [`javascript/quickstart.mjs`](javascript/quickstart.mjs) | The npm package in Node: `init`, `parse`, `parseFields`, `parseBatch` and `anonymizer` on invented addresses. Run with `node examples/javascript/quickstart.mjs` after `npm run build:wasm` in `crates/doorplate-js` ([the guide](../docs/javascript.md)) |
| [`javascript/custom_layer.mjs`](javascript/custom_layer.mjs) | A custom layer in the npm package: `loadLayer` on the Riverbend demo layer, a parser with `customLayer`, the key with and without it, and a `LayerError`. Run with `node examples/javascript/custom_layer.mjs` ([the guide](../docs/javascript.md#custom-layers)) |
| [`javascript/require.cjs`](javascript/require.cjs) | The npm package from CommonJS: `require`, `init`, `parse` and a `ParseError`. Run with `node examples/javascript/require.cjs` after `npm run build:wasm` and `npm run build:cjs` in `crates/doorplate-js` ([the guide](../docs/javascript.md#commonjs)) |
| [`polars_pipeline.py`](polars_pipeline.py) | Polars: `parse_column` on a CSV, picking columns, finding rows with warnings, duplicates by key, pre-split columns with `parse_fields_many`, a display column |
| [`pandas_pipeline.py`](pandas_pipeline.py) | The same with pandas |
| [`duckdb_pipeline.py`](duckdb_pipeline.py) | DuckDB: `doorplate_parse` and `doorplate_parse_fields` in SQL, and `parse_column` on a relation (needs `pip install "doorplate[duckdb]"`) |
| [`anonymize_example.py`](anonymize_example.py) | `doorplate.Anonymizer`: obfuscate a messy file before sharing it, and how many lines still parse the same way (the CLI: `doorplate anonymize`; [the page](../docs/anonymizing.md)). The notebook has a section on it too |
| [`custom_layer_example.py`](custom_layer_example.py) | A custom layer: writes a tiny one (a suffix spelling, a place and a ZIP), loads it with `doorplate.load_layer`, and shows the parse, the key and the `custom_layer` provenance with and without it (the CLI: `doorplate layer check` and `--custom-layer`; [the page](../docs/custom-layers.md)) |
| [`layers/riverbend-demo/`](layers/riverbend-demo), [`layers/template/`](layers/template) | A working custom layer for an invented county (the guide's example, the notebook's "Your own spellings and places" section) and an annotated template to copy ([the guide](../docs/custom-layers.md), with a prompt for an LLM) |
| [`usaddress_migration.py`](usaddress_migration.py) | Moving a usaddress script over by changing one import, `import doorplate.compat as usaddress`: `parse`, `tag`, `tag_mapping`, `strict=True` and `RepeatedLabelError`, and what differs ([the page](../docs/usaddress-compat.md)) |
| [`data/addresses_oneline.csv`](data/addresses_oneline.csv) | One address per row in a single column (street, PO box, rural route, general delivery, a unit, a blank row) |
| [`data/addresses_split.csv`](data/addresses_split.csv) | Line 1, line 2, city, state and ZIP in separate columns, with gaps |
| [`data/addresses_messy.txt`](data/addresses_messy.txt) | One line per address as people type them: lowercase, `c/o`, a country, an intersection, no state |

## Run them

From the repository root, with the package built (`maturin develop` in
`crates/doorplate-py`) and the extras you need:

```sh
pip install pandas polars duckdb pyarrow jupyter
python examples/polars_pipeline.py
python examples/pandas_pipeline.py --out /tmp/parsed.csv
python examples/duckdb_pipeline.py                       # needs duckdb and pyarrow
jupyter lab examples/quickstart.ipynb
```

The CLI on a file (build it with `cargo build --release -p doorplate-cli`):

```sh
target/release/doorplate parse-file examples/data/addresses_oneline.csv --column address -o /tmp/parsed.csv
target/release/doorplate parse-file examples/data/addresses_split.csv --column line1 --line2 line2 --city city --state state --zip zip
target/release/doorplate parse - < examples/data/addresses_messy.txt
target/release/doorplate anonymize examples/data/addresses_oneline.csv --column address -o /tmp/anon.csv --seed 1   # or: anonymize - < file.txt
target/release/doorplate parse "123 north main street apt 4, miami fl 33101" --display   # or --long, --usps
```

The tests in `crates/doorplate-py/tests/test_examples.py` run the scripts and the
notebook, so the examples stay current.
