# Lint-bomb performance benchmark

This benchmark measures the pinned Oxlint 1.81.0 JavaScript plugin pipeline.
It runs all registered public rules separately and together, records diagnostic counts and
identities, and measures CLI startup with and without the plugin.

## Reproduce

Install the pinned dependencies, then pass a directory of TypeScript sources as
`--corpus`. Without that option, the harness benchmarks `examples/`.
Set `FLOW_STATE_REWRITE_SRC` to the source directory from the recorded snapshot
below to reproduce those measurements. For another directory, omit the revision
label: `--corpus-revision` records provenance; it does not check out that revision.

```sh
nub install --frozen-lockfile
nub run build
node benchmarks/run.mjs \
  --plugin dist/index.js \
  --corpus "$FLOW_STATE_REWRITE_SRC" \
  --corpus-revision 0097b4c13fb0efd452d0f07f40b9f2dd3bac1206 \
  --warmups 1 --trials 3 --threads 1 \
  --out /tmp/lint-bomb-current.json
```

`run.mjs` adds deterministic files under Flow State admission, app, model,
runtime, host, and public-entrypoint paths. Those paths activate option-backed
rules. It also adds two same-name type-alias files and a 2,500-function stress
file. The safe alias file sorts before the unsafe one; the harness requires the
unsafe file to be the sole diagnostic for the focused dictionary-rule pair.
Each measured process must produce the same diagnostic identities and counts.

To compare the cache against the same source snapshot with only that cache
disabled, run:

```sh
node benchmarks/cache-comparison.mjs \
  --corpus "$FLOW_STATE_REWRITE_SRC" \
  --corpus-revision 0097b4c13fb0efd452d0f07f40b9f2dd3bac1206 \
  --warmups 1 --trials 5 --threads 1 \
  --out /tmp/lint-bomb-cache-comparison.json
```

That command snapshots `src/`, builds cached and cache-disabled variants from
matching copies, runs the focused pair and all-rule configuration, and fails if
diagnostic counts or identities differ. Generated files and build output stay
outside the repo.

## Recorded measurements after five correctness rounds

These results include the former personal Flow State rule. They precede its extraction;
the current public plugin contains 70 rules.

[latest.json](./latest.json) records the latest rebuilt plugin on the identical
177-file corpus below: one warmup, five trials, one Oxlint thread, Apple M4 Pro.
All 71 rules ran together; only the two dictionary rules were also timed individually.

| Configuration                   | Median wall time |                  Range |
| ------------------------------- | ---------------: | ---------------------: |
| No plugin                       |        62.213 ms |       61.106–67.510 ms |
| Plugin loaded, no rules enabled |       107.368 ms |     104.157–133.446 ms |
| All 71 rules                    |     1,372.038 ms | 1,347.050–1,426.884 ms |
| Two dictionary rules together   |       668.938 ms |     659.475–706.006 ms |

Wall times include process startup and parsing. This run is not a new
cache-disabled comparison. The earlier cache measurements below remain scoped
to their recorded source snapshot.

## Earlier recorded measurements

These measurements precede the subsequent correctness repair rounds. They establish
the cache improvement for the source hash below, not timings for the latest source.

Environment: Darwin 24.6.0, Apple M4 Pro, arm64, Node 24.21.0,
Oxlint 1.81.0. All runs used one Oxlint thread. The fixed corpus contains 177
files, 104,176 lines, and 4,012,643 bytes; its content-and-path SHA-256 is
`93b4c6b11b541eaa99cf103c92434ba29b709d6512d0d9efab07e2c2cdb5d284`.
The repository input is the read-only Flow State source snapshot
`0097b4c13fb0efd452d0f07f40b9f2dd3bac1206`.

| Run                                   | Trials | Whole-plugin wall median | Oxlint `start_time` | Diagnostics | Zero-diagnostic rules |
| ------------------------------------- | -----: | -----------------------: | ------------------: | ----------: | --------------------: |
| Archived lint-bomb snapshot `70f2a0e` |      3 |             1,528.330 ms |             1.479 s |         654 |                    46 |
| Repaired lint-bomb snapshot           |      3 |             1,320.614 ms |             1.273 s |         680 |                    45 |
| Same-source cache disabled            |      5 |             1,525.764 ms |             1.476 s |         680 |                    45 |
| Same-source cache enabled             |      5 |             1,317.400 ms |             1.265 s |         680 |                    45 |

The isolated cache experiment reduced focused-pair median wall time from
862.995 ms to 660.375 ms (23.5%) and whole-plugin time from 1,525.764 ms to
1,317.400 ms (13.7%). Ranges did not overlap for either comparison. All 680
diagnostic identities and counts matched between cache-disabled and cached
runs. The harness fixture reported only the unsafe same-name alias.

The archived-to-repaired comparison includes the rule repairs made before measurement;
its 26-diagnostic increase is not attributed to the cache. The
same-source comparison isolates the cache change. A runtime probe confirmed
Oxlint passes the same `Program` object to both environment consumers within a
file and a distinct object for the next file. Each repeated CLI process
reported the same unsafe-alias diagnostic.

The initial 175-file corpus had 48 rules with no diagnostics. The two added
alias files activate the explicit-any and unsafe-dictionary rules, so the
expanded corpus has 46 zero-diagnostic rules on the archived baseline and 45
on the measured repaired source.

The measured repaired lint-bomb source tree hash is
`09cff0fdded9eee7de4e99a598d3a211a147572419e2f5329a54ba1a0340038d`.

`--debug timings` was requested, and `oxlint --help` advertises rule timings,
but this JS-plugin run emitted no timing table. `results.json` records all 71
individual fresh-process medians and diagnostic counts. Those wall times
include process startup, plugin loading, and corpus parsing; they are not
per-rule CPU costs. The whole-plugin timings and same-source comparison are
the performance evidence used for the cache decision.

The archived baseline used the immutable `70f2a0e` source snapshot. To measure
that snapshot again, point `LINT_BOMB_BASELINE` at its extracted tree and use
this build-and-run sequence:

```sh
TASK_TMP_ROOT="$(mktemp -d)"
mkdir -p "$TASK_TMP_ROOT/baseline/dist"
ln -s "$PWD/node_modules" "$TASK_TMP_ROOT/node_modules"
node_modules/.bin/esbuild "$LINT_BOMB_BASELINE/src/index.ts" \
  --bundle --platform=node --format=esm --target=node22 \
  --packages=external \
  --outfile="$TASK_TMP_ROOT/baseline/dist/index.js" \
  --legal-comments=inline
node benchmarks/run.mjs \
  --plugin "$TASK_TMP_ROOT/baseline/dist/index.js" \
  --corpus "$FLOW_STATE_REWRITE_SRC" \
  --corpus-revision 0097b4c13fb0efd452d0f07f40b9f2dd3bac1206 \
  --warmups 1 --trials 3 --threads 1 \
  --out /tmp/lint-bomb-baseline.json
```

See [results.json](./results.json) for the 71 per-rule timings, full diagnostic
counts, corpus metadata, startup measurements, and same-source cache comparison.
