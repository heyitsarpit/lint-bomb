import { eslintCompatPlugin } from "@oxlint/plugins";

import { noParallelDiagnosticErrorsRule } from "./no-parallel-diagnostic-errors.ts";

export default eslintCompatPlugin({
  meta: { name: "flow-state" },
  rules: {
    "no-parallel-diagnostic-errors": noParallelDiagnosticErrorsRule,
  },
});
