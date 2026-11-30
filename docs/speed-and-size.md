# Speed, size and memory

The headline is the [parser showdown](#against-usaddress-and-libpostal)'s cost table: doorplate, usaddress and libpostal
timed on the same strings in one session. The rest of the page is doorplate's own costs in more detail ([Rust](#rust),
[Python](#python), [DataFrames and DuckDB](#dataframes-and-duckdb), [size and memory](#size-and-memory)) and
[how speed moved by release](#speed-by-version).

**Build and machine.** 0.7.3 (`c872eeb`, the `v0.7.3` release), measured 2026-11-30, unless a table says otherwise.
0.7.3 parses exactly as 0.7.0, the accuracy baseline. One machine (Intel Core i9-9900K, Linux on WSL2), where wall time
varies 5 to 15% between runs and more between days: compare figures within one table. Accuracy is on
[Benchmarks: accuracy](benchmarks.md); how to rerun these scripts and profile the engine is in
[Running the benchmarks](running-benchmarks.md).

## Against usaddress and libpostal

From the [showdown report](https://github.com/jeremeybingham/address-parser-showdown/blob/main/report/REPORT.md), section 8:
the v0.2.0 pinned run of 2026-11-30 (doorplate 0.7.3, usaddress 0.5.16, libpostal with the Senzing 1.2.0 model). 100,000
strings (the golden set's 2,439 repeated), median of 5 passes, 4 CPUs; each parser's own Python call is timed, without
the adapter.

| | doorplate | usaddress | libpostal |
|---|---|---|---|
| Strings per second, one process | **116,327** | 9,036 | 14,884 |
| Strings per second, 4 processes | **310,011** | 26,655 | 43,876 |
| Load time (import and first parse) | 0.003 s | 0.011 s | 3.413 s |
| Memory after loading, one process | 27 MB | 27 MB | 2,958 MB |
| Memory, 4 processes together | 36 MB | 42 MB | 11,771 MB |
| Install size | 6.5 MB | 4.8 MB | 2,993 MB |

- **doorplate is about 13 times as fast as usaddress and 8 times as fast as libpostal** in one process. libpostal
  needs about 3 GB of memory and disk per process; the other two need under 30 MB.
- **One string per call.** doorplate also has a batch call, `parse_many`, which runs on several threads with the GIL
  released; neither of the others has one ([next table](#the-suites-speed-run)).
- **Noise.** Earlier showdown runs measured usaddress and libpostal at 8,947 and 15,565 strings per second
  (2026-11-23) and 8,952 and 14,577 (2026-11-16). The 4-process row is the noisiest: doorplate's five passes in this run
  ranged from 279,510 to 458,230.

### The suite's speed run

`python benchmarks/suite.py speed --with-libpostal`: the suite's 19,586 strings, 4 CPUs, best of 3.

| | Strings per second | Against usaddress |
|---|---|---|
| usaddress `parse` (1 thread; no batch call) | 9,096 | 1.0x |
| libpostal `parse_address`, 1 process | 16,140 | 1.8x |
| libpostal `parse_address`, 4 processes | 53,652 | 5.9x |
| doorplate `parse_tokens`, 1 thread | 108,903 | 12.0x |
| doorplate `parse_many`, 1 thread | 156,438 | 17.2x |
| doorplate `parse_many`, 4 threads | 467,770 | 51.4x |

- doorplate is 6.7x libpostal on one thread (`parse_tokens`) and 8.7x on four (threads against processes).
- libpostal (Senzing model) loads in 3.9 s per process, left out of the timing, and holds 2,950 MB after loading; four
  processes hold 11,764 MB together. It needs processes because `parse_address` holds the GIL. doorplate peaks at 159 MB
  (one thread, usaddress loaded) and 156 MB (four threads).

## Rust

`crates/doorplate/benches/parse.rs` (criterion): the median of one run, one thread unless noted, unpinned (it varies by
a few percent between runs).

| Benchmark | Time |
|---|---|
| `parse`, street only (`1305 SUNWOOD DR`) | 1.46 µs |
| `parse`, military | 2.35 µs |
| `parse`, highway | 2.83 µs |
| `parse`, PO box | 2.86 µs |
| `parse`, unit and ZIP+4 | 3.59 µs |
| `parse`, full one line | 3.72 µs |
| `parse_fields` (street, city, state, ZIP) | 4.28 µs |
| The corpus inputs, one by one | 8.03 ms |
| The same, `parse_many` (`--features rayon`, 14 threads) | 1.77 ms |
| `key` | 0.31 µs |
| `to_usps` | 0.61 µs |
| `slug` | 0.81 µs |
| `to_reso` | 1.18 µs |

A parse takes 1.5 to 4.3 µs; each output form takes 0.3 to 1.2 µs more, and a `ParsedAddress` builds one only when
asked.

The command-line tool (`doorplate parse-file`) read 440,288 Florida records (five input columns) and wrote about 30
columns each at 30,400 rows per second on one thread. That was an older build on private files: read it as an order of
magnitude.

## Python

`benchmarks/speed_python.py`: 100,000 addresses (the inputs repeated), pinned to 4 CPUs, best of five, time per
address. [fastaddress](https://github.com/vinvomero/fastaddress) (MIT, 0.1.0) runs usaddress's trained model in Rust
behind the same API, so it is the fair speed baseline; usaddress 0.5.16 runs live.

| | Corpus inputs | Geocode addresses |
|---|---|---|
| doorplate `parse` (a whole `ParsedAddress`) | 6.1 µs | 6.6 µs |
| doorplate `parse`, then `key()` and `to_usps()` | 9.0 µs | 9.7 µs |
| doorplate `tag` | 8.9 µs | 9.4 µs |
| doorplate `parse_tokens` (labels, the shape of `usaddress.parse`) | 8.9 µs | 9.5 µs |
| doorplate `parse_many` (4 threads) | 2.2 µs | 2.5 µs |
| fastaddress `parse` (labels) | 10.1 µs | 11.4 µs |
| fastaddress `tag` (a dict) | 10.5 µs | 11.3 µs |
| usaddress `parse` | 94.8 µs | 97.3 µs |
| usaddress `tag` | 104.6 µs | 101.4 µs |

- **Like for like (labels)**, `parse_tokens` is 10.7x and 10.2x as fast as `usaddress.parse`; fastaddress takes 1.14x
  and 1.20x its time. fastaddress gave exactly usaddress's output on every input tried, so its accuracy is usaddress's.
- **`parse` returns the whole `ParsedAddress`** in less time than either of the others takes for the labels.
- **`parse_many` is the only batch call:** 44x and 39x `usaddress.parse` on 4 threads. Unpinned on all 14 threads it
  takes 1.4 and 1.6 µs an address (67x and 60x).

## DataFrames and DuckDB

`crates/doorplate-py/benchmarks/bench_batch.py`: 100,000 corpus addresses, 4 CPUs.

| | Time | Against a loop of `parse` |
|---|---|---|
| A loop of `parse` | 0.615 s | 1.0x |
| `parse_many` | 0.211 s | 2.9x |
| `parse_many`, then a pandas frame (seven columns) | 0.401 s | 1.5x |
| `parse_many`, then a Polars frame (seven columns) | 0.311 s | 2.0x |
| pandas `parse_column` (15 columns) | 0.509 s | 1.2x |
| Polars `parse_column` (15 columns) | 0.382 s | 1.6x |
| DuckDB functions (`doorplate.duckdb`), 7 struct fields | 0.273 s | 2.3x |
| DuckDB functions, 15 struct fields | 0.450 s | 1.4x |
| `to_dict()` on every row: after a loop / after `parse_many` | 2.683 s / 1.914 s | 0.2x / 0.3x |

- **Reading attributes from 100,000 Python objects is most of the time**; `to_dict()` costs about three parses.
- **`parse_column` builds each column in Rust** (one list of strings per column, a thread per column, GIL released)
  instead of reading Python objects, so it gains more as the columns grow. No Arrow dependency was added; the remaining
  cost is Python strings. The pre-split path (`parse_fields_many`) still goes through Python objects.
- **DuckDB:** building the struct grows with the fields, so ask only for those you need. In an older run on all 14
  threads, a 1,000,000-row table with four fields ran at about 213,000 rows per second against about 280,000 for
  `parse_many` on the same strings.

## Size and memory

`benchmarks/size_memory.py`.

| | Size |
|---|---|
| `doorplate` CLI binary (release, as built) | 6.8 MB (6.6 MB stripped) |
| `doorplate` wheel (abi3, one wheel per platform) | 2.5 MB (6.5 MB unpacked; the extension module is 6.4 MB) |
| `doorplate` crate package / Python source distribution | 0.9 MB / 1.0 MB |
| The npm package (`crates/doorplate-js`), packed | 2.1 MB (5.9 MB unpacked) |
| `usaddress` and its dependencies, installed | 4.8 MB (the model is 0.1 MB; the rest is python-crfsuite) |

- **No data file to download or load.** The word tables, the national place list and the Florida curated rows are
  compiled in, and the crate and the source distribution carry them, so both build from a clean directory.
- **The binary and the extension grew 1.5 MB in 0.6.2** (5.2 to 6.7 MB, 4.8 to 6.3 MB; the wheel 2.1 to 2.5 MB), when
  `build.rs` began writing the place and ZIP tables as static data instead of building them on the first parse (the
  likely cause; not bisected).
- **In Node 20** the `.wasm` is 5.9 MB (2.1 MB gzipped, 1.6 MB brotli), mostly the place and street tables. Over 4,000
  inputs (every 14th of the suite's `doorplate` file), one pinned CPU, best of 5: init 29 ms, first parse 0.3 ms,
  `parse` about 53 µs a row, `parseBatch` about 23 µs a row.

Peak resident memory of a fresh Python process parsing 100,000 addresses (corpus inputs repeated):

| | Import | After import | After the batch |
|---|---|---|---|
| Python alone | | 16 MB | |
| doorplate, loop of `parse`, each result dropped | 1 ms | 16 MB | 21 MB |
| usaddress, loop of `parse`, each result dropped | 10 ms | 18 MB | 20 MB |
| doorplate, loop of `parse`, 100,000 results kept | 1 ms | 16 MB | 164 MB |
| usaddress, loop of `parse`, 100,000 results kept | 10 ms | 18 MB | 137 MB |
| doorplate, `parse_many`, 100,000 results kept | 1 ms | 16 MB | 259 MB |

Parsing with each result dropped adds about 5 MB to the process for doorplate and 4 MB for usaddress. A kept `ParsedAddress` holds every component and its source
spans (about 1.4 KB, against about 1.1 KB for usaddress's token list). `parse_many` builds all its results at once on
several threads, so its peak is higher than a loop's. usaddress loads its model on its first call, so its memory after
import understates it.

## Speed by version

The engine alone, without Python: `profile_loop` built from each tag with frame pointers, on one pinned CPU
(`taskset -c 2`), over the first 4,000 `natural` inputs of `benchmarks/profile_inputs.py`, 20 repetitions, best of
five, the median of three alternating rounds; and the instruction count from callgrind over 20,000 parses, which
repeats exactly. Wall time moves between sessions, so each table is one session: compare columns of one table only.

**The 0.7.x line** (2026-11-30, the code of `v0.7.3` with the four earlier tags rebuilt beside it; the rounds agreed
within 1%, except 0.6.2's, 5.89 to 6.19 µs):

| | 0.6.2 | 0.7.0 | 0.7.1 | 0.7.2 | 0.7.3 |
|---|---|---|---|---|---|
| Wall time per parse | 5.97 µs | 6.41 µs | 5.69 µs | 5.26 µs | 5.27 µs |
| Parses per second | 167,628 | 156,085 | 175,737 | 190,047 | 189,838 |
| Instructions per parse | 47,059 | 48,978 | 43,011 | 38,285 | 37,440 |

- **0.7.0 is the rule release:** 7% more time and 4% more instructions than 0.6.2. Every rule PR passed the 1%
  guard; their steps on CI add up to +4.5% (the largest: #738 and #785, +0.67% each).
- **0.7.1 and 0.7.2 are speed releases** with no parse change: 0.7.1 skips scans that cannot match and reuses
  buffers; 0.7.2 removes work done twice and allocations it did not need.
- **0.7.3 changes no parse either.** It runs 2.2% fewer instructions than 0.7.2 (#875) in the same wall time.
- **0.7.3 against 0.7.0:** 18% less time (1.22x the parses per second) and 24% fewer instructions; against 0.6.2, 12%
  less time and 20% fewer instructions.

**Earlier releases** (2026-11-13, the same method with `profile_loop` from `v0.6.1` built into each tag; the rounds
agreed within about 2%):

| | 0.3.1 | 0.4.0 | 0.4.1 | 0.5.0 | 0.5.1 | 0.6.0 | 0.6.1 |
|---|---|---|---|---|---|---|---|
| Wall time per parse | 25.75 µs | 21.08 µs | 21.01 µs | 23.16 µs | 10.56 µs | 11.18 µs | 8.10 µs |
| Parses per second | 38,831 | 47,428 | 47,604 | 43,179 | 94,661 | 89,436 | 123,453 |
| Instructions per parse | about 187,200 | about 156,500 | about 157,500 | about 171,600 | about 86,200 | about 89,700 | about 62,700 |

- **The rule releases cost time:** 0.5.0 took 10% longer than 0.4.1, 0.6.0 6% longer than 0.5.1.
- **The speed releases:** 0.5.1 halves 0.5.0's time; 0.6.1 takes 27% less than 0.6.0 (1.38x the parses per second);
  0.6.2, measured on 2026-11-14 against 0.6.1 rebuilt beside it, takes 24.6% less time than 0.6.1 and 25.1% fewer
  instructions.

**From Python, every release.** The showdown's
[releases appendix](https://github.com/jeremeybingham/address-parser-showdown/blob/main/report/RELEASES.md) timed each
published wheel in one session (2026-11-30, the golden set's strings, one process, 4 CPUs) and measured its installed
size:

| Release | Strings per second | Install size |
|---|---|---|
| 0.1.0 | 31,396 | 4.1 MB |
| 0.2.0 | 39,436 | 4.1 MB |
| 0.3.0 | 39,179 | 4.2 MB |
| 0.3.1 | 38,974 | 4.2 MB |
| 0.4.0 | 43,606 | 4.4 MB |
| 0.4.1 | 43,543 | 4.9 MB |
| 0.5.0 | 39,563 | 5.0 MB |
| 0.5.1 | 75,401 | 4.8 MB |
| 0.6.0 | 71,882 | 4.9 MB |
| 0.6.1 | 93,831 | 4.9 MB |
| 0.6.2 | 113,259 | 6.4 MB |
| 0.7.0 | 104,581 | 6.4 MB |
| 0.7.1 | 115,350 | 6.5 MB |
| 0.7.2 | 120,998 | 6.5 MB |
| 0.7.3 | 120,361 | 6.5 MB |

The Python figures move less than the engine's, because the Python object work around a parse did not change. The
appendix's 4-process figures vary too much within that session to rank releases (0.7.1 to 0.7.3 parse identically but
measured 320,595 to 466,807).
