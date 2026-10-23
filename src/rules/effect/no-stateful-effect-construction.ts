import { defineRule } from "@oxlint/plugins";

import { resolveVariable } from "../../shared/scope.ts";

import type { ESTree, SourceCode } from "@oxlint/plugins";

import { isImportedFromEffect } from "../../shared/effect/effect-import.ts";
import { memberName, unwrapExpression } from "../../shared/effect/effect-call.ts";
import { isLazyEffectWorkflowCallee } from "../../shared/effect/effect-workflow.ts";
import { isTestFile } from "../../shared/file-scope.ts";

type FunctionNode = ESTree.ArrowFunctionExpression | ESTree.Function;

type FunctionState = {
  readonly node: FunctionNode;
  readonly effectReturning: boolean;
  readonly lazyCallback: boolean;
};

const lazyCallbacks = new Set(["sync", "suspend", "map", "flatMap", "tap", "andThen", "forEach"]);
// Constructor calls return an Effect; namespace membership alone is insufficient evidence.
const effectConstructors = new Set([
  "succeed",
  "sync",
  "suspend",
  "gen",
  "fail",
  "failCause",
  "die",
  "try",
  "tryPromise",
  "promise",
  "sleep",
  "yieldNow",
]);
const nativeMutators = {
  Map: new Set(["set", "delete", "clear"]),
  Set: new Set(["add", "delete", "clear"]),
  Array: new Set([
    "copyWithin",
    "fill",
    "pop",
    "push",
    "reverse",
    "shift",
    "sort",
    "splice",
    "unshift",
  ]),
};

function isEffectType(sourceCode: SourceCode, type: ESTree.TSType): boolean {
  if (type.type === "TSParenthesizedType") return isEffectType(sourceCode, type.typeAnnotation);
  if (type.type !== "TSTypeReference") return false;
  return type.typeName.type === "Identifier"
    ? isImportedFromEffect(sourceCode, type.typeName, new Set(["Effect"]))
    : type.typeName.type === "TSQualifiedName" &&
        type.typeName.right.name === "Effect" &&
        type.typeName.left.type === "Identifier" &&
        isImportedFromEffect(sourceCode, type.typeName.left, new Set(["Effect"]));
}

function isEffectCall(sourceCode: SourceCode, expression: ESTree.Expression): boolean {
  const value = unwrapExpression(expression);
  if (value.type !== "CallExpression") return false;
  const callee = unwrapExpression(value.callee);
  if (callee.type !== "MemberExpression") return false;
  const method = memberName(callee);
  return (
    (effectConstructors.has(method ?? "") &&
      isImportedFromEffect(sourceCode, callee.object, new Set(["Effect"]))) ||
    (method === "make" &&
      isImportedFromEffect(
        sourceCode,
        callee.object,
        new Set(["Deferred", "Queue", "Scope", "Ref"]),
      ))
  );
}

function isEffectReturningExpression(
  sourceCode: SourceCode,
  expression: ESTree.Expression,
  seen = new Set<ESTree.Node>(),
): boolean {
  const value = unwrapExpression(expression);
  if (seen.has(value)) return false;
  seen.add(value);
  if (isEffectCall(sourceCode, value)) return true;
  if (
    value.type === "MemberExpression" &&
    new Set(["void", "never", "interrupt"]).has(memberName(value) ?? "") &&
    isImportedFromEffect(sourceCode, value.object, new Set(["Effect"]))
  )
    return true;
  if (value.type !== "ArrowFunctionExpression" && value.type !== "FunctionExpression") return false;
  if (value.body === null) return false;
  if (
    value.returnType !== null &&
    value.returnType !== undefined &&
    isEffectType(sourceCode, value.returnType.typeAnnotation)
  ) {
    return true;
  }
  if (value.body.type !== "BlockStatement")
    return isEffectReturningExpression(sourceCode, value.body, seen);
  return value.body.body.some(
    (statement) =>
      statement.type === "ReturnStatement" &&
      statement.argument !== null &&
      isEffectReturningExpression(sourceCode, statement.argument, seen),
  );
}

function isEffectReturningFunction(sourceCode: SourceCode, node: FunctionNode): boolean {
  if (
    node.returnType !== null &&
    node.returnType !== undefined &&
    isEffectType(sourceCode, node.returnType.typeAnnotation)
  ) {
    return true;
  }
  if (node.body === null) return false;
  if (node.body.type !== "BlockStatement")
    return isEffectReturningExpression(sourceCode, node.body);
  return node.body.body.some(
    (statement) =>
      statement.type === "ReturnStatement" &&
      statement.argument !== null &&
      isEffectReturningExpression(sourceCode, statement.argument),
  );
}

function isLazyEffectCallback(sourceCode: SourceCode, node: FunctionNode): boolean {
  let parent: ESTree.Node = node.parent;
  while (
    parent.type === "ParenthesizedExpression" ||
    parent.type === "TSAsExpression" ||
    parent.type === "TSSatisfiesExpression" ||
    parent.type === "TSNonNullExpression" ||
    parent.type === "TSInstantiationExpression"
  ) {
    parent = parent.parent;
  }
  if (parent.type !== "CallExpression") return false;
  const callee = unwrapExpression(parent.callee);
  if (isLazyEffectWorkflowCallee(sourceCode, callee)) return true;
  return (
    callee.type === "MemberExpression" &&
    isImportedFromEffect(sourceCode, callee.object, new Set(["Effect"])) &&
    lazyCallbacks.has(memberName(callee) ?? "")
  );
}

function rootIdentifier(expression: ESTree.Expression): ESTree.IdentifierReference | null {
  let current = unwrapExpression(expression);
  while (current.type === "MemberExpression") {
    current = unwrapExpression(current.object);
  }
  return current.type === "Identifier" ? current : null;
}

function isCaptured(
  sourceCode: SourceCode,
  expression: ESTree.Expression,
  state: FunctionState,
): boolean {
  const identifier = rootIdentifier(expression);
  if (identifier === null) return false;
  const variable = resolveVariable(sourceCode, identifier);
  if (variable === null) return true;
  let owner: ESTree.Node | null = variable.scope.block;
  while (owner !== null) {
    if (
      owner.type === "FunctionDeclaration" ||
      owner.type === "FunctionExpression" ||
      owner.type === "ArrowFunctionExpression"
    )
      break;
    owner = owner.parent;
  }
  return owner !== state.node;
}

function isMutatingCall(
  sourceCode: SourceCode,
  node: ESTree.CallExpression,
  state: FunctionState,
): boolean {
  const callee = unwrapExpression(node.callee);
  if (callee.type !== "MemberExpression") return false;
  const receiver = unwrapExpression(callee.object);
  const method = memberName(callee);
  if (receiver.type !== "Identifier" || method === null || !isCaptured(sourceCode, receiver, state))
    return false;
  const variable = resolveVariable(sourceCode, receiver);
  if (
    variable === null ||
    variable.defs.length !== 1 ||
    variable.references.some((reference) => reference.isWrite() && !reference.init)
  )
    return false;
  const definition = variable.defs[0];
  if (
    definition.type !== "Variable" ||
    definition.node.type !== "VariableDeclarator" ||
    definition.node.init === null
  )
    return false;
  const initial = unwrapExpression(definition.node.init);
  if (initial.type === "ArrayExpression") return nativeMutators.Array.has(method);
  if (initial.type !== "NewExpression" || initial.callee.type !== "Identifier") return false;
  const constructor = resolveVariable(sourceCode, initial.callee);
  if (constructor !== null && constructor.defs.length > 0) return false;
  switch (initial.callee.name) {
    case "Map":
      return nativeMutators.Map.has(method);
    case "Set":
      return nativeMutators.Set.has(method);
    case "Array":
      return nativeMutators.Array.has(method);
    default:
      return false;
  }
}

function isInsideEffectSucceed(sourceCode: SourceCode, node: ESTree.Node): boolean {
  let current: ESTree.Node | null = node.parent;
  while (current !== null && current.type !== "Program") {
    if (
      current.type === "FunctionDeclaration" ||
      current.type === "FunctionExpression" ||
      current.type === "ArrowFunctionExpression"
    )
      return false;
    if (current.type === "CallExpression") {
      const callee = unwrapExpression(current.callee);
      if (
        callee.type === "MemberExpression" &&
        memberName(callee) === "succeed" &&
        isImportedFromEffect(sourceCode, callee.object, new Set(["Effect"]))
      )
        return true;
    }
    current = current.parent;
  }
  return false;
}

/** Warn on direct captured writes and recognized native collection mutations before execution. */
export const noStatefulEffectConstructionRule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Warn on captured writes and directly recognized native collection mutations made while constructing an Effect-returning function.",
    },
    messages: {
      construction:
        "Review this captured-state write during Effect construction. For execution-time mutation, use the owner's Effect-native operation, Effect.sync for a synchronous operation, or an executed Effect.gen/Effect.fn generator. Use Effect.suspend for an Effect-producing factory. Keep fresh local builders plain and do not wrap already-lazy constructors such as Deferred.make or Scope.make. Mutable initial values must be allocated in the intended execution or Layer lifetime.",
    },
  },
  createOnce(context) {
    const functions: FunctionState[] = [];
    const enterFunction = (node: FunctionNode) => {
      functions.push({
        node,
        effectReturning: isEffectReturningFunction(context.sourceCode, node),
        lazyCallback: isLazyEffectCallback(context.sourceCode, node),
      });
    };
    const exitFunction = () => {
      functions.pop();
    };
    const reportIfConstruction = (node: ESTree.Node, captured: boolean) => {
      const state = functions.at(-1);
      if (state === undefined || !state.effectReturning || state.lazyCallback || !captured) return;
      context.report({ node, messageId: "construction" });
    };

    return {
      ArrowFunctionExpression: enterFunction,
      "ArrowFunctionExpression:exit": exitFunction,
      FunctionExpression: enterFunction,
      "FunctionExpression:exit": exitFunction,
      FunctionDeclaration: enterFunction,
      "FunctionDeclaration:exit": exitFunction,
      AssignmentExpression(node: ESTree.AssignmentExpression) {
        if (isTestFile(context.filename) || isInsideEffectSucceed(context.sourceCode, node)) return;
        const state = functions.at(-1);
        if (state !== undefined)
          reportIfConstruction(
            node,
            isCaptured(context.sourceCode, node.left as ESTree.Expression, state),
          );
      },
      UpdateExpression(node: ESTree.UpdateExpression) {
        if (isTestFile(context.filename) || isInsideEffectSucceed(context.sourceCode, node)) return;
        const state = functions.at(-1);
        if (state !== undefined)
          reportIfConstruction(
            node,
            isCaptured(context.sourceCode, node.argument as ESTree.Expression, state),
          );
      },
      CallExpression(node: ESTree.CallExpression) {
        if (isTestFile(context.filename)) return;
        const state = functions.at(-1);
        if (
          state !== undefined &&
          state.effectReturning &&
          !state.lazyCallback &&
          isMutatingCall(context.sourceCode, node, state)
        ) {
          context.report({ node, messageId: "construction" });
        }
      },
    };
  },
});
