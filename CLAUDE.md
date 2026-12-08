# CLAUDE.md

@AGENTS.md

Rust-core US address parser (`doorplate`) with a PyO3 Python wrapper. Read
`docs/how-it-works.md` first. The rules that must hold and the build commands are in `AGENTS.md`, imported above;
this file holds the process we follow when working on the project with Claude Code.

## Workflow
- Before finishing a task run the three `cargo` commands in `AGENTS.md` ("Build and test"), and the `fuzz/` check after a change to a public type. Rebuild the Python extension after every Rust change.
- Every parsing bug fixed gets a golden-corpus case (`docs/tests/corpus.md`); when more cases pass, rerun with `UPDATE_CORPUS_BASELINE=1` and commit `tests/corpus/passing.txt`. A parse rule gets a row in `docs/usps-pub28-notes.md`; after changing one the corpus emitters follow, run `python3 tools/corpus/emit_expect.py --check tests/corpus/*.jsonl`. After changing a table in `crates/doorplate/data/`, run `python3 tools/pub28/verify.py --cache DIR --fetch --emitter`.
- Before finishing any change, find it in `docs/change-checklist.md` and update every page in its row in the same change: the five READMEs (CONTRIBUTING.md, "Package pages and READMEs"), the docs index and `mkdocs.yml` nav, docstrings in `__init__.pyi` or a line in `docs/cli.md` plus an example for new public API (CONTRIBUTING.md, "Documentation"), and `AGENTS.md` when commands, rules, layout or doc links change.
- Major processes need a go-ahead (general rule in `~/.claude/CLAUDE.md`): extracting the Netsyms archive, a full Netsyms run, a download. Harness scripts print a plan and need `--confirm`: show the plan and wait. Tests, the sample comparison and read-only counts need no approval.
- **Every parse-rule PR runs the standard measurement before the PR is opened, with no asking:** `job measure-NAME tools/compare/measure_rule_pr.sh BASE_REF NAME`, then `job sample-NAME tools/compare/measure_sample.sh NAME`, one after the other, each with `run_in_background`; do not switch branches between them (what they run: `docs/tools/harness.md`, step 5). It is for every rule, not only one-line ones. The PR body quotes the counts (`local-data/keycompare/diff-NAME.txt`, `measure-NAME/`); never write "not run" for a part of it: if a part cannot run, say why and ask. A key-affecting rule is also measured against the frozen checkpoint keys with `tools/compare/key_diff.py diff`. Full Netsyms runs happen once after a batch of rules and on the release commit.
- Review queues: build the **comparison** queue (`tools/review/compare_sample.py`) by default (`docs/tools/review.md`, "Which queue to build"); read the source's `INVENTORY.md` quirks first. A flagged queue only for a stated reason, recorded on #225.
- Pitfalls met more than once are listed in CONTRIBUTING.md ("Pitfalls"); read them before a speed, CLI or corpus change.

## Local notes

Machine facts are in `~/.claude/CLAUDE.md`. What is specific to this project on this machine (the venv, where things
stand, the gotchas that bite in most sessions) is in `local-data/SESSION.md`, git-ignored and imported below. Reference
notes on the private data, the local tools and the download helpers are in `local-data/README.md`; the session history
(lessons by date) is in `local-data/HISTORY.md`. Read those when a task needs them; they are not imported.

@local-data/SESSION.md
