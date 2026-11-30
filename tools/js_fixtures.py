#!/usr/bin/env python3
"""Regenerate crates/doorplate-js/test/fixtures.json: the native `doorplate parse` record for a fixed list of
invented addresses, and `doorplate anonymize --seed N` of a few of them for two seeds (one above 2^53, which a
JavaScript number cannot hold). The JavaScript package's parity tests compare the wasm output to it (spans aside).

    cargo build --release -p doorplate-cli && python3 tools/js_fixtures.py [path/to/doorplate]
"""
import json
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
ANON_INPUTS = INPUTS[:11] + ["55 Bayview Dr", "77 Bayview Dr", "Suite 4B Harbor Plaza"]


def anonymized(binary, seed, text):
    """The text and `faithful` for one input: one call each, so the summary line's count is this row's."""
    p = subprocess.run([binary, "anonymize", "--seed", str(seed)], input=text + "\n", check=True, capture_output=True, text=True)
    faithful = "the parser reads 1 (" in p.stderr
    assert faithful or "the parser reads 0 (" in p.stderr, "unexpected summary line from doorplate anonymize"
    return {"input": text, "text": p.stdout.rstrip("\n"), "faithful": faithful}


def main():
    binary = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "target/release/doorplate")
    rows = []
    for text in INPUTS:
        out = subprocess.run([binary, "parse", text], check=True, capture_output=True, text=True).stdout
        rows.append({"input": text, "record": json.loads(out)})
    anon = [{"seed": str(seed), "rows": [anonymized(binary, seed, t) for t in ANON_INPUTS]} for seed in SEEDS]
    data = {"records": rows, "errors": EMPTY, "anonymize": anon}
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {len(rows)} records and {len(SEEDS)} x {len(ANON_INPUTS)} anonymized rows to {OUT.relative_to(ROOT)}")


main()
