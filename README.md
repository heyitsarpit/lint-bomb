# lint-bomb

An opt-in Oxlint plugin with rules for TypeScript, Effect, and Flow State. Configure rules with the
`lint-bomb/` prefix.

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
