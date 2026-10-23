import { defineRule } from "@oxlint/plugins";

import type { ESTree, SourceCode } from "@oxlint/plugins";

import { resolveVariable } from "../../shared/scope.ts";
import { isImportedFromEffect } from "../../shared/effect/effect-import.ts";
import { memberName, unwrapExpression } from "../../shared/effect/effect-call.ts";
import { isLazyEffectWorkflowCallee } from "../../shared/effect/effect-workflow.ts";
import { isTestFile } from "../../shared/file-scope.ts";

type FunctionNode = ESTree.Function | ESTree.ArrowFunctionExpression;

const executionCallbacks = new Set(["sync", "suspend", "map", "flatMap", "tap", "andThen"]);

function enclosingFunction(node: ESTree.Node): FunctionNode | null {
  let current = node.parent;
  while (current !== null) {
    if (
      current.type === "FunctionDeclaration" ||
      current.type === "FunctionExpression" ||
      current.type === "ArrowFunctionExpression"
    )
      return current;
    current = current.parent;
  }
  return null;
}

function isExecutedCallback(sourceCode: SourceCode, fn: FunctionNode): boolean {
  let current: ESTree.Node = fn;
  while (
    current.parent?.type === "ParenthesizedExpression" ||
    current.parent?.type === "TSAsExpression" ||
    current.parent?.type === "TSSatisfiesExpression"
  ) {
    current = current.parent;
  }
  const parent = current.parent;
  if (
    parent?.type !== "CallExpression" ||
    !parent.arguments.some((argument) => argument === current)
  )
    return false;
  if (isLazyEffectWorkflowCallee(sourceCode, parent.callee)) return true;
  const callee = unwrapExpression(parent.callee);
  return (
    callee.type === "MemberExpression" &&
    executionCallbacks.has(memberName(callee) ?? "") &&
    isImportedFromEffect(sourceCode, callee.object, new Set(["Effect"]))
  );
}

function succeedArgument(sourceCode: SourceCode, node: ESTree.Node): ESTree.Node | null {
  const fn = enclosingFunction(node);
  if (fn !== null && isExecutedCallback(sourceCode, fn)) return null;
  let current = node.parent;
  while (current !== null && current !== fn) {
    if (current.type === "CallExpression") {
      const callee = unwrapExpression(current.callee);
      const argument = current.arguments[0];
      if (
        callee.type === "MemberExpression" &&
        memberName(callee) === "succeed" &&
        isImportedFromEffect(sourceCode, callee.object, new Set(["Effect"])) &&
        argument !== undefined &&
        argument.type !== "SpreadElement" &&
        node.start >= argument.start &&
        node.end <= argument.end
      )
        return argument;
    }
    current = current.parent;
  }
  return null;
}

function writesExternalBinding(
  sourceCode: SourceCode,
  target: ESTree.Node,
  node: ESTree.Node,
): boolean {
  let root = target;
  while (root.type === "MemberExpression") root = unwrapExpression(root.object);
  if (root.type !== "Identifier") return false;
  const variable = resolveVariable(sourceCode, root);
  const fn = enclosingFunction(node);
  // Fresh local builders are outside this warning's scope. Do not infer alias ownership.
  return (
    fn === null ||
    variable === null ||
    !variable.defs.some(
      (definition) => definition.type === "Variable" && enclosingFunction(definition.node) === fn,
    )
  );
}

/** Warn on direct writes to captured or parameter state while constructing a success value. */
export const noEagerStatefulEffectSucceedRule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Warn on direct captured or parameter writes inside Effect.succeed arguments outside recognized execution callbacks.",
    },
    messages: {
      eager:
        "This Effect.succeed argument writes to captured or parameter state during argument evaluation. For execution-time mutation, use the owner's Effect-native operation or Effect.sync so each execution performs the change. Pure construction can remain in Effect.succeed.",
    },
  },
  createOnce(context) {
    const reported = new Set<ESTree.Node>();
    const check = (node: ESTree.AssignmentExpression | ESTree.UpdateExpression) => {
      if (isTestFile(context.filename)) return;
      const argument = succeedArgument(context.sourceCode, node);
      if (argument === null || reported.has(argument)) return;
      const target = node.type === "AssignmentExpression" ? node.left : node.argument;
      if (!writesExternalBinding(context.sourceCode, target, node)) return;
      reported.add(argument);
      context.report({ node: argument, messageId: "eager" });
    };
    return {
      Program() {
        reported.clear();
      },
      AssignmentExpression: check,
      UpdateExpression: check,
    };
  },
});
