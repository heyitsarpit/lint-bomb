import { createRuleTester } from "../../src/shared/test/rule-tester.ts";
import { noParallelDiagnosticErrorsRule } from "./no-parallel-diagnostic-errors.ts";

const tester = createRuleTester("no-parallel-diagnostic-errors");

tester.run("no-parallel-diagnostic-errors", noParallelDiagnosticErrorsRule, {
  valid: [
    {
      code: 'import { Data } from "effect"; let { TaggedError: make }: { TaggedError: (tag: string) => object } = Data; make = () => ({}); make("local");',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
    {
      code: 'import { Data } from "effect"; const { TaggedError: make } = Data; function inspect(make: (tag: string) => object) { make("local"); }',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },

    {
      code: 'import { Schema } from "effect"; class Diagnostic extends Schema.TaggedError<Diagnostic>()("Diagnostic", {}) {}',
      filename: "/project/packages/flow-state-rewrite/src/diagnostic/diagnostic.ts",
    },
    {
      code: 'import { Schema } from "effect"; class Diagnostic extends Schema.TaggedError<Diagnostic>("flow-state/Diagnostic")("Diagnostic", {}) {}',
      filename: "/project/packages/flow-state-rewrite/src/diagnostic/diagnostic.ts",
    },
    {
      code: 'import { Schema } from "effect"; const S = Schema; class Diagnostic extends S.TaggedError<Diagnostic>()("Diagnostic", {}) {}',
      filename: "/project/packages/flow-state-rewrite/src/diagnostic/diagnostic.ts",
    },
    {
      code: 'const Schema = { TaggedError: () => undefined }; Schema.TaggedError("local");',
      filename: "/project/packages/flow-state-rewrite/src/local.ts",
    },
    {
      code: "class LocalErrorBase {} class FeatureFailure extends LocalErrorBase {}",
      filename: "/project/packages/flow-state-rewrite/src/local.ts",
    },
    {
      code: "function define(Error: new () => object) { class LocalError extends Error {} }",
      filename: "/project/packages/flow-state-rewrite/src/local.ts",
    },
    {
      code: "const Error = class {}; class LocalError extends Error {}",
      filename: "/project/packages/flow-state-rewrite/src/local.ts",
    },
    {
      code: "const globalThis = { Error: class {} }; class LocalError extends globalThis.Error {}",
      filename: "/project/packages/flow-state-rewrite/src/local.ts",
    },
    {
      code: "function define(global: { Error: new () => Error }) { class LocalError extends global.Error {} }",
      filename: "/project/packages/flow-state-rewrite/src/local.ts",
    },
    {
      code: 'import { Data } from "effect"; let D = Data; D.TaggedError("local");',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
    {
      code: 'import { Data } from "effect"; let D = Data; D = unrelated; D.TaggedError("local");',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
    {
      code: 'const D = { TaggedError: () => undefined }; const DD = D; const Tagged = DD.TaggedError; Tagged("local");',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
    {
      code: 'const first = second; const second = first; first.TaggedError("local");',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
  ],
  invalid: [
    {
      code: 'import { Data } from "effect"; let { TaggedError: make } = Data; make("Failure");',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'import { Data } from "effect"; const { TaggedError: make } = Data; function inspect() { let make = () => ({}); make = local; } make("Failure");',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },

    {
      code: 'import { Schema } from "effect"; class Diagnostic { readonly factory = Schema.TaggedError("NotADeclaration"); }',
      filename: "/project/packages/flow-state-rewrite/src/diagnostic/diagnostic.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'import { Data, Schema } from "effect"; class A extends Data.TaggedError("A") {} class B extends Schema.TaggedError<B>()("B", {}) {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }, { messageId: "parallel" }],
    },
    {
      code: 'import { Data as D } from "effect"; class A extends D["TaggedError"]("A") {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'import { Schema as S } from "effect"; class A extends S["TaggedError"]<A>()("A", {}) {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'import { Schema } from "effect"; const S = Schema; class A extends (S)[`TaggedError`]<A>()("A", {}) {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'import { Data } from "effect"; class A extends Data[`TaggedError`]("A") {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'import * as Fx from "effect"; class A extends Fx.Data.TaggedError("A") {} class B extends Error {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }, { messageId: "parallel" }],
    },
    {
      code: 'import * as Fx from "effect"; class A extends Fx["Schema"]["TaggedError"]<A>()("A", {}) {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'import { Data } from "effect"; const { TaggedError: makeError } = Data; class A extends makeError("A") {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'import { Data } from "effect"; const D = Data; const DD = D; const Tagged = DD.TaggedError; class A extends Tagged("A") {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'import { Schema } from "effect"; const S = Schema; const SS = S; const Tagged = SS["TaggedError"]; class A extends Tagged<A>()("A", {}) {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: "class FeatureError extends Error {}",
      filename: "C:\\project\\packages\\flow-state-rewrite\\src\\feature.ts",
      errors: [{ messageId: "parallel" }],
    },
    {
      code: 'class Dot extends globalThis.Error {} class StringKey extends globalThis["Error"] {} class TemplateKey extends globalThis[`Error`] {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }, { messageId: "parallel" }, { messageId: "parallel" }],
    },
    {
      code: 'class Dot extends global.Error {} class StringKey extends global["Error"] {}',
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
      errors: [{ messageId: "parallel" }, { messageId: "parallel" }],
    },
  ],
});

tester.run("no-parallel-diagnostic-errors-round3", noParallelDiagnosticErrorsRule, {
  valid: [
    {
      code: "class Local {}; const Base = Local; class Failure extends Base {}",
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
    {
      code: "function define(Error) { const Base = Error; class Failure extends Base {} }",
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
    {
      code: "let Base = Error; Base = Local; class Failure extends Base {}",
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
  ],
  invalid: [
    {
      code: "const Base = Error; class Failure extends Base {}",
      errors: [
        {
          messageId: "parallel",
        },
      ],
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
    {
      code: "const Base = globalThis.Error; const Alias = Base; const Failure = class extends Alias {};",
      errors: [
        {
          messageId: "parallel",
        },
      ],
      filename: "/project/packages/flow-state-rewrite/src/feature.ts",
    },
  ],
});
