/**
 * Oxlint に内蔵されていない、このプロジェクト固有のルール
 *
 * ルートの oxlint.config.ts から `local/<ルール名>` で使う。
 */

const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;
const CAMEL_CASE = /^_*[a-z][A-Za-z0-9]*$/;
const CAMEL_OR_PASCAL_CASE = /^_*[A-Za-z][A-Za-z0-9]*$/;
const UPPER_CASE = /^_*[A-Z][A-Z0-9_]*$/;

const EFFECT_HOOKS = new Set([
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
]);

/** 分割代入や既定値を含むパターンから、宣言される識別子をすべて取り出す */
function collectBindings(pattern) {
  switch (pattern?.type) {
    case "Identifier":
      return [pattern];
    case "ObjectPattern":
      return pattern.properties.flatMap((property) =>
        collectBindings(
          property.type === "RestElement" ? property : property.value
        )
      );
    case "ArrayPattern":
      return pattern.elements.flatMap((element) => collectBindings(element));
    case "AssignmentPattern":
      return collectBindings(pattern.left);
    case "RestElement":
      return collectBindings(pattern.argument);
    default:
      return [];
  }
}

/** 命名規則（型 PascalCase / 変数 camelCase・PascalCase・UPPER_CASE / 引数 camelCase） */
const namingConvention = {
  meta: { type: "suggestion", schema: [] },
  create(context) {
    const check = (id, isValid, message) => {
      if (id && !isValid(id.name)) {
        context.report({ node: id, message: `「${id.name}」: ${message}` });
      }
    };
    const checkType = (node) => {
      check(
        node.id,
        (name) => PASCAL_CASE.test(name),
        "型・クラスの名前は PascalCase にしてください。"
      );
    };
    const checkFunction = (node) => {
      check(
        node.id,
        (name) => CAMEL_OR_PASCAL_CASE.test(name),
        "関数の名前は camelCase（コンポーネントは PascalCase）にしてください。"
      );
      for (const id of node.params.flatMap((param) => collectBindings(param))) {
        check(
          id,
          (name) => CAMEL_CASE.test(name) || /^_+$/.test(name),
          "引数の名前は camelCase にしてください。"
        );
      }
    };

    return {
      TSTypeAliasDeclaration: checkType,
      TSInterfaceDeclaration: checkType,
      TSEnumDeclaration: checkType,
      ClassDeclaration: checkType,
      FunctionDeclaration: checkFunction,
      FunctionExpression: checkFunction,
      ArrowFunctionExpression: checkFunction,
      VariableDeclarator(node) {
        for (const id of collectBindings(node.id)) {
          check(
            id,
            (name) =>
              CAMEL_OR_PASCAL_CASE.test(name) ||
              UPPER_CASE.test(name) ||
              /^_+$/.test(name),
            "変数の名前は camelCase / PascalCase / UPPER_CASE にしてください。"
          );
        }
      },
    };
  },
};

/** 呼び出しを囲む関数のうち、名前を持つ最も内側のものがカスタムフック（use*）かどうか */
function isInsideCustomHook(node) {
  for (let current = node.parent; current; current = current.parent) {
    const name =
      current.type === "FunctionDeclaration"
        ? current.id?.name
        : current.type === "ArrowFunctionExpression" ||
            current.type === "FunctionExpression"
          ? current.parent.type === "VariableDeclarator" &&
            current.parent.id.name
          : undefined;
    if (name) {
      return /^use[A-Z]/.test(name);
    }
  }
  return false;
}

/** カスタムフックの外での useEffect 系フックの呼び出しを禁止する */
const noUseEffect = {
  meta: { type: "problem", schema: [] },
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node;
        const name =
          callee.type === "MemberExpression"
            ? callee.property.name
            : callee.name;
        if (EFFECT_HOOKS.has(name) && !isInsideCustomHook(node)) {
          context.report({
            node: callee,
            message: `${name} をコンポーネントで直接使えません。データ取得は useLiveQuery、状態同期は Zustand の action、操作への反応はイベントハンドラで書いてください。システム制御が理由の場合だけカスタムフック（use*）に隠蔽し、理由をコメントで残します。`,
          });
        }
      },
    };
  },
};

/** ルールを無効化するコメント（eslint-disable / oxlint-disable）を禁止する */
const noDisableDirective = {
  meta: { type: "problem", schema: [] },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (/^\s*(?:eslint|oxlint)-disable/.test(comment.value)) {
            context.report({
              // ファイル全体の無効化は以降の報告を消すため、その手前（先頭）に報告する
              loc: { start: { line: 1, column: 0 }, end: { line: 1, column: 0 } },
              message: `${String(comment.loc.start.line)} 行目: コメントでルールを無効化しないでください。実装側を直すか、例外が必要な理由をユーザーに相談してください。`,
            });
          }
        }
      },
    };
  },
};

export default {
  meta: { name: "local" },
  rules: {
    "naming-convention": namingConvention,
    "no-disable-directive": noDisableDirective,
    "no-use-effect": noUseEffect,
  },
};
