# Personal Flow State plugin

This project-specific policy is separate from the public lint-bomb plugin.
It is excluded from the public bundle and README vendoring instructions.

Register this checkout's `personal/flow-state/index.ts` separately under the plugin name `flow-state`.
Enable `flow-state/no-parallel-diagnostic-errors` only for the Flow State project.
The plugin uses shared helpers from this checkout's `src/` directory.

Run its tests with `nub run test:personal`. The full repository check includes them.

## no-parallel-diagnostic-errors

### Prescription

**Scope:** Flow State rewrite source only.

Within Flow State's configured diagnostic architecture, extend the canonical Diagnostic
representation and its owned projectors. Outside that project contract, use domain Data.TaggedError
values internally and Schema.TaggedError for encoded contracts. Do not impose Diagnostic on generic
consumers.

**Failing target**

File: `src/feature.ts` within the Flow State rewrite source tree.

```ts
import { Data, Schema } from "effect";
class A extends Data.TaggedError("A") {}
class B extends Schema.TaggedError<B>()("B", {}) {}
```

**Message**

Do not define another Flow State error type. Use Diagnostic; add a diagnostic code and owned projector when a new failure needs representation.

