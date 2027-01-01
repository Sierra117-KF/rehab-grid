/**
 * Oxlint に内蔵されていない、このプロジェクト固有のルール
 *
 * ルートの oxlint.config.ts から `local/<ルール名>` で使う。
 */

const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;
const CAMEL_CASE = /^_*[a-z][A-Za-z0-9]*$/;
const CAMEL_OR_PASCAL_CASE = /^_*[A-Za-z][A-Za-z0-9]*$/;
const UPPER_CASE = /^_*[A-Z][A-Z0-9_]*$/;

const DISABLE_DIRECTIVE = /^\s*(?:eslint|oxlint)-disable/;

const FUNCTION_TYPES = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
]);

const EFFECT_HOOKS = new Set([
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
]);

/** 変数・プロパティに使える名前（camelCase / PascalCase / UPPER_CASE）かどうか */
function isVariableName(name) {
  return CAMEL_OR_PASCAL_CASE.test(name) || UPPER_CASE.test(name);
}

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

/** 命名規則（型 PascalCase / 変数・メンバー camelCase・PascalCase・UPPER_CASE / 引数 camelCase） */
const namingConvention = {
  meta: { type: "suggestion", schema: [] },
  create(context) {
    const check = (id, isValid, message) => {
      if (id && !isValid(id.name)) {
        context.report({ node: id, message: `「${id.name}」: ${message}` });
      }
    };
    const checkType = (id) => {
      check(
        id,
        (name) => PASCAL_CASE.test(name),
        "型・クラス・型引数の名前は PascalCase にしてください。"
      );
    };
    const checkDeclaredType = (node) => {
      checkType(node.id);
    };
    const checkVariables = (pattern) => {
      for (const id of collectBindings(pattern)) {
        check(
          id,
          (name) => isVariableName(name) || /^_+$/.test(name),
          "変数の名前は camelCase / PascalCase / UPPER_CASE にしてください。"
        );
      }
    };
    const checkImport = (node) => {
      checkVariables(node.local);
    };
    // 名前を決める側（クラスと型）だけを見る。オブジェクトリテラルのキーと引用符付きの
    // キーは、Web App Manifest のように外部の仕様で決まるものがあるため対象外
    const checkMember = (node) => {
      if (
        !node.computed &&
        (node.key.type === "Identifier" ||
          node.key.type === "PrivateIdentifier")
      ) {
        check(
          node.key,
          isVariableName,
          "プロパティ・メソッドの名前は camelCase / PascalCase / UPPER_CASE にしてください。"
        );
      }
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
      TSTypeAliasDeclaration: checkDeclaredType,
      TSInterfaceDeclaration: checkDeclaredType,
      TSEnumDeclaration: checkDeclaredType,
      ClassDeclaration: checkDeclaredType,
      TSTypeParameter(node) {
        checkType(node.name);
      },
      FunctionDeclaration: checkFunction,
      FunctionExpression: checkFunction,
      ArrowFunctionExpression: checkFunction,
      VariableDeclarator(node) {
        checkVariables(node.id);
      },
      CatchClause(node) {
        checkVariables(node.param);
      },
      ImportDefaultSpecifier: checkImport,
      ImportNamespaceSpecifier: checkImport,
      PropertyDefinition: checkMember,
      MethodDefinition: checkMember,
      TSPropertySignature: checkMember,
      TSMethodSignature: checkMember,
    };
  },
};

/** 関数の名前（変数に代入した関数は変数名）を取り出す */
function getFunctionName(node) {
  return node.parent.type === "VariableDeclarator"
    ? node.parent.id.name
    : node.id?.name;
}

/**
 * カスタムフック（use*）の定義かどうか
 *
 * 関数宣言と変数への代入だけを認める。`memo(function useFoo() {})` のように
 * 引数として渡した関数は、名前が use* でもコンポーネントなので認めない。
 */
function isHookDefinition(node) {
  return (
    (node.type === "FunctionDeclaration" ||
      node.parent.type === "VariableDeclarator") &&
    /^use[A-Z]/.test(getFunctionName(node))
  );
}

/**
 * 呼び出しがカスタムフックの中にあるかどうか
 *
 * 名前を持つ最も内側の関数に加えて、最も外側の関数もフックであることを求める。
 * コンポーネントの中でフックを定義して、制限を避けられないようにするため。
 */
function isInsideCustomHook(node) {
  const functions = [];
  for (let current = node.parent; current; current = current.parent) {
    if (FUNCTION_TYPES.has(current.type)) {
      functions.push(current);
    }
  }
  const innermostNamed = functions.find((fn) => getFunctionName(fn));
  return (
    innermostNamed !== undefined &&
    isHookDefinition(innermostNamed) &&
    isHookDefinition(functions.at(-1))
  );
}

/** メンバーアクセスのプロパティ名（`a.b` と `a["b"]`）を取り出す。変数なら undefined */
function getPropertyName({ computed, property }) {
  return computed ? property.value : property.name;
}

/** カスタムフックの外での useEffect 系フックの呼び出しを禁止する */
const noUseEffect = {
  meta: { type: "problem", schema: [] },
  create(context) {
    /** `import { useEffect as x }` の別名 → 元の名前 */
    const aliases = new Map();
    /** `import React` / `import * as React` の名前 */
    const namespaces = new Set();

    const getEffectName = (callee) => {
      if (callee.type === "MemberExpression") {
        return namespaces.has(callee.object.name)
          ? getPropertyName(callee)
          : undefined;
      }
      return aliases.get(callee.name) ?? callee.name;
    };

    return {
      Program(program) {
        for (const node of program.body) {
          if (
            node.type === "ImportDeclaration" &&
            node.source.value === "react"
          ) {
            for (const { type, local, imported } of node.specifiers) {
              if (type === "ImportSpecifier") {
                aliases.set(local.name, imported.name);
              } else {
                namespaces.add(local.name);
              }
            }
          }
        }
      },
      CallExpression(node) {
        const name = getEffectName(node.callee);
        if (EFFECT_HOOKS.has(name) && !isInsideCustomHook(node)) {
          context.report({
            node: node.callee,
            message: `${name} をコンポーネントで直接使えません。データ取得は useLiveQuery、状態同期は Zustand の action、操作への反応はイベントハンドラで書いてください。システム制御が理由の場合だけ、コンポーネントの外で定義したカスタムフック（use*）に隠蔽し、理由をコメントで残します。`,
          });
        }
      },
    };
  },
};

/**
 * ルールを無効化するコメント（eslint-disable / oxlint-disable）を禁止する
 *
 * context.report() の報告は、位置をどこにしても無効化コメント自体で消せてしまう。
 * 例外を投げるとファイルの検査が失敗として扱われ、コメントでは消せない。
 */
const noDisableDirective = {
  meta: { type: "problem", schema: [] },
  create(context) {
    return {
      Program() {
        const lines = context.sourceCode
          .getAllComments()
          .filter(({ value }) => DISABLE_DIRECTIVE.test(value))
          .map(({ loc }) => loc.start.line);
        if (lines.length > 0) {
          const error = new Error(
            `${lines.join(", ")} 行目: コメントでルールを無効化しないでください。実装側を直すか、例外が必要な理由をユーザーに相談してください。`
          );
          // Oxlint は stack を表示する。呼び出し履歴は不要なので、メッセージだけにする
          error.stack = error.message;
          throw error;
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
