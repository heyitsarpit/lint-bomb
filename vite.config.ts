import { defineConfig } from "vite-plus";
import lintBomb from "./src/index.ts";

const demos = ["examples/booking.ts", "examples/routing.ts"];
const allRules = Object.fromEntries(
  Object.keys(lintBomb.rules).map((name) => [`lint-bomb/${name}`, "error"]),
);

export default defineConfig({
  staged: {
    "examples/**/*.{ts,md}": "vp check --fix",
  },
  fmt: {
    printWidth: 100,
    tabWidth: 2,
    useTabs: false,
  },
  lint: {
    options: { typeAware: true, typeCheck: true },
    plugins: ["eslint", "typescript", "unicorn", "oxc", "import"],
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "lint-bomb", specifier: "./src/index.ts" },
    ],
    rules: {
      ...allRules,
      // Opt-in per project, scoped to its pure core or hot paths with `sourceRoots` / `exceptPaths`.
      "lint-bomb/no-allocation-in-loop": "off",
      "lint-bomb/no-clock": "off",
      "lint-bomb/no-discarded-effect-error": "off",
      "lint-bomb/no-entropy": "off",
      "lint-bomb/no-hand-tagged-literal": "off",
      "lint-bomb/no-json-stringify": "off",
      "lint-bomb/no-tag-literal-comparison": "off",
      "lint-bomb/no-throw-in-core": "off",
      "lint-bomb/no-timers": "off",
      "lint-bomb/no-eager-stateful-effect-succeed": "warn",
      "lint-bomb/no-stateful-effect-construction": "warn",
      complexity: ["error", { max: 6 }],
      "lint-bomb/no-excessive-cognitive-complexity": [
        "error",
        { threshold: 8, minimumBranches: 1 },
      ],
      "no-else-return": "error",
      "no-unneeded-ternary": "error",
      // lint-bomb/no-empty-object-type replaces it: `{}` stays allowed as an empty TaggedEnum variant.
      "typescript/no-empty-object-type": "off",
      "typescript/no-extraneous-class": "error",
      "typescript/no-misused-promises": "error",
      "typescript/no-namespace": "error",
      "typescript/no-unsafe-function-type": "error",
      "typescript/no-unsafe-type-assertion": "error",
      "typescript/no-unnecessary-condition": "error",
      "typescript/no-unnecessary-type-arguments": "error",
      "typescript/no-unnecessary-type-assertion": "error",
      "typescript/no-unnecessary-type-constraint": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "vite-plus/prefer-vite-plus-imports": "error",
      "lint-bomb/no-effect-runner-in-domain": ["error", { allowedFiles: demos }],
      "lint-bomb/no-inward-module-dependency": [
        "error",
        {
          profiles: demos.map((sourceRoot) => ({
            sourceRoot,
            forbiddenRoots: ["examples/style.ts", "src"],
          })),
        },
      ],
      "lint-bomb/no-package-dist-or-self-import-in-src": [
        "error",
        {
          packageName: "lint-bomb",
          sourceRoot: "examples",
        },
      ],
      "lint-bomb/no-public-entrypoint-export-drift": [
        "error",
        {
          sourceRoot: "examples",
          entrypoints: ["style.ts", "booking.ts", "routing.ts", "tracking.ts", "reporting.ts"],
        },
      ],
    },
    ignorePatterns: ["dist/**", "src/**", "test/**"],
  },
  test: {
    include: ["examples/**/*.test.ts"],
  },
});
