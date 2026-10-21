# lint-bomb

An opt-in Oxlint plugin with rules for TypeScript, Effect, and Flow State. Configure rules with the
`lint-bomb/` prefix.

See [the draft style guide](STYLE.md) for the code style informing future rule prescriptions.
The [examples](examples/) share formatting, linting, and tests configured in [vite.config.ts](vite.config.ts).

| File                                          | Purpose                                         | Run                       |
| --------------------------------------------- | ----------------------------------------------- | ------------------------- |
| [style.ts](examples/style.ts)                 | Effect API reference and style choices          | Read alongside `STYLE.md` |
| [booking.ts](examples/booking.ts)             | Atomic reservations and idempotent retries      | `nub run demo`            |
| [routing.ts](examples/routing.ts)             | Validated policies and shared service Layers    | `nub run demo:policy`     |
| [tracking.ts](examples/tracking.ts)           | Bounded backoff, deadlines, and injectable time | `nub run check:demo`      |
| [reporting.ts](examples/reporting.ts)         | Zoned calendar days, DST, and usage totals      | `nub run check:demo`      |
| [announcements.ts](examples/announcements.ts) | One Service, memory/file implementation Layers  | `nub run check:demo`      |

Run `nub run check:demo` for formatting, type checking, linting, and behavior checks.
Run `nub run fmt:demo` to format the examples.
All 73 lint-bomb rules are enabled, with cyclomatic complexity capped at six.
Host runner and architecture boundaries are configured explicitly.
The Flow State-specific rule remains enabled but does not apply to these examples.
The booking store is in-memory. The routing gateway simulates attempts and sends no notifications.
Example dependencies remain development-only.
See the [boundary review](examples/README.md) for requirements, invariants, test IDs, and open findings.
Effectful checks use `@effect/vitest`; pure checks remain plain tests.

## Install from a local tarball

The package is not published to a registry. From this repository, build a tarball; then run the
remaining commands from a consumer project:

```sh
mkdir -p /tmp/lint-bomb-packages
nub pack --pack-destination /tmp/lint-bomb-packages
cd /path/to/consumer
nub add --save-dev --save-exact oxlint@1.81.0
nub add --save-dev lint-bomb@file:/tmp/lint-bomb-packages/lint-bomb-0.1.0.tgz
nub install
```

Register the package and select rules in `.oxlintrc.json`:

```json
{
  "jsPlugins": [{ "name": "lint-bomb", "specifier": "lint-bomb" }],
  "rules": {
    "lint-bomb/no-explicit-any": "error",
    "lint-bomb/require-readable-spacing": "error"
  }
}
```

## Develop

Requires Node.js 22.18 or newer and `nub@0.7.5`.

```sh
nub install
nub run check
nub run build
```

`nub run check` typechecks the entrypoint, runs the rule suite and source CLI test, then installs the
packed tarball in an isolated consumer and verifies diagnostics and autofix.
The check also runs example formatting, lint/type checks, and behavior tests.
