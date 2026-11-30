#!/usr/bin/env python3
"""Regenerate crates/doorplate-js/test/fixtures.json: the native `doorplate parse` record for a fixed list of
invented addresses, its `--tag` and `--usaddress` views, records with `--default-state` for inputs that name no
state, `doorplate anonymize --seed N` of a few of them for two seeds (one above 2^53, which a JavaScript number
cannot hold), and records with `--custom-layer` for the demo layer in `examples/layers/riverbend-demo` (its file texts
and what `doorplate layer check` reports go in as well, so the package test needs no file outside the package). The JavaScript package's parity tests compare the wasm output to it (spans aside).

    cargo build --release -p doorplate-cli && python3 tools/js_fixtures.py [path/to/doorplate]
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "crates/doorplate-js/test/fixtures.json"
INPUTS = [
    "123 N Main St Apt 4, Springfield IL 62704",
    "1600 Elm Avenue NW, Washington DC 20500-0001",
    "PO Box 12, Reno NV 89501",
    "PSC 123 Box 45, APO AE 09001",
    "Calle 5 Urb Las Flores, San Juan PR 00901",
    "12 Café Ünïcode St, Miami FL 33101",
    "77 Emoji Rd 😀, Austin TX 78701",
    "RR 2 Box 45, Cody WY 82414",
    "500 S Glued Hwy 9 Suite 300 Tampa FL 33602",
    "9 West 5th Street Unit B, New York NY 10001",
    "General Delivery, Nome AK 99762",
    "x" * 3000 + " St, Boise ID 83702",
]
EMPTY = [""]  # native exits with an error; the package returns an `error` record
SEEDS = [7, 2**64 - 5]
# Inputs with no state, for `--default-state` (a code and a name); FL reads `CR` as CIRCLE.
STATELESS = ["12 Oak Cr, Tampa", "500 Elm St Apt 2, Orlando", "9 Pecan Ln, Austin", "PO Box 7, Springfield"]
DEFAULT_STATES = ["FL", "Texas"]
LAYER_DIR = ROOT / "examples/layers/riverbend-demo"
LAYER_FILES = {"layer": "layer.toml", "aliases": "aliases.toml", "overrides": "overrides.toml", "places": "places.tsv", "zips": "zips.tsv"}
# Inputs the demo layer changes (the Python demo-layer test's), one it leaves alone, and one with a default state too.
LAYER_INPUTS = [
    "120 Fern Hollow Trayl, Fern Holow, WA 98991",
    "5 Pine Lanne, Lantrn Port, WA",
    "88 Nrth Lantern Rd Sute 4, Lantern Port WA 98991",
    "9 Oak St 98991 Riverbend Territory",
    "123 N Main St Apt 4, Springfield IL 62704",
]
LAYER_WITH_STATE = ("WA", "7 Cedar Trayl, Fern Hollow")
ANON_INPUTS = INPUTS[:11] + ["55 Bayview Dr", "77 Bayview Dr", "Suite 4B Harbor Plaza"]


def anonymized(binary, seed, text):
    """The text and `faithful` for one input: one call each, so the summary line's count is this row's."""
    p = subprocess.run([binary, "anonymize", "--seed", str(seed)], input=text + "\n", check=True, capture_output=True, text=True)
    faithful = "the parser reads 1 (" in p.stderr
    assert faithful or "the parser reads 0 (" in p.stderr, "unexpected summary line from doorplate anonymize"
    return {"input": text, "text": p.stdout.rstrip("\n"), "faithful": faithful}


def cli(binary, *args):
    return json.loads(subprocess.run([binary, "parse", *args], check=True, capture_output=True, text=True).stdout)


def layer_check(binary):
    """`doorplate layer check DIR`: name, version, fingerprint and the counts, read from its report."""
    out = subprocess.run([binary, "layer", "check", str(LAYER_DIR)], check=True, capture_output=True, text=True).stdout
    name, version, fingerprint = re.match(r"ok: layer (\S+) (\S+) \(fingerprint ([0-9a-f]{16})\)", out).groups()
    counts = {m[1]: int(m[0]) for m in re.findall(r"^  (\d+) (.+)$", out, re.M)}
    return {"name": name, "version": version, "fingerprint": fingerprint, "counts": counts}


def custom_layer(binary):
    files = {k: (LAYER_DIR / f).read_text(encoding="utf-8") for k, f in LAYER_FILES.items() if (LAYER_DIR / f).exists()}
    lay = ["--custom-layer", str(LAYER_DIR)]
    rows = [{"input": t, "record": cli(binary, t, *lay), "tag": cli(binary, t, "--tag", *lay)} for t in LAYER_INPUTS]
    st, text = LAYER_WITH_STATE
    with_state = {"default_state": st, "input": text, "record": cli(binary, text, "--default-state", st, *lay)}
    return {"files": files, "check": layer_check(binary), "rows": rows, "with_default_state": with_state}


def main():
    binary = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "target/release/doorplate")
    rows = []
    for text in INPUTS:
        out = subprocess.run([binary, "parse", text], check=True, capture_output=True, text=True).stdout
        rows.append({"input": text, "record": json.loads(out)})
    views = [{"input": t, "tag": cli(binary, t, "--tag"), "tokens": cli(binary, t, "--usaddress")} for t in INPUTS]
    states = [
        {"default_state": st, "rows": [{"input": t, "record": cli(binary, t, "--default-state", st),
                                        "tag": cli(binary, t, "--tag", "--default-state", st)} for t in STATELESS]}
        for st in DEFAULT_STATES
    ]
    anon = [{"seed": str(seed), "rows": [anonymized(binary, seed, t) for t in ANON_INPUTS]} for seed in SEEDS]
    data = {"records": rows, "errors": EMPTY, "views": views, "default_state": states, "anonymize": anon,
            "custom_layer": custom_layer(binary)}
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {len(rows)} records with views, {len(DEFAULT_STATES)} x {len(STATELESS)} default-state rows {len(SEEDS)} x {len(ANON_INPUTS)} anonymized rows and {len(LAYER_INPUTS) + 1} custom-layer rows to {OUT.relative_to(ROOT)}")


main()
