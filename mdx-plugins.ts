import type { Root as HastRoot, RootContent as HastRootContent } from "hast";
import type {
  FootnoteDefinition,
  Parents,
  PhrasingContent,
  Root,
  RootContent,
} from "mdast";
import { gfmFootnoteFromMarkdown } from "mdast-util-gfm-footnote";
import type { MdxJsxFlowElement, MdxJsxTextElement } from "mdast-util-mdx-jsx";
import { gfmFootnote } from "micromark-extension-gfm-footnote";
// unified の Data に micromarkExtensions 等の型を追加する
import type {} from "remark-parse";
import type { Processor } from "unified";

// 段落内の改行（とその前後の空白）を取り除く
export const remarkJoinLines = () => (tree: Root) => {
  const visit = (node: Root | RootContent) => {
    if (node.type === "text") {
      node.value = node.value.replace(/[ \t]*\r?\n[ \t]*/g, "");
    }
    if ("children" in node) {
      node.children.forEach(visit);
    }
  };
  visit(tree);
};

// 脚注記法（[^key] と [^key]: ...）を <Fn n="1" /> と
// 文書末尾の <Footnotes><FootnoteItem n="1">...</FootnoteItem></Footnotes> に変換する
// 番号は本文中で最初に参照された順に振られる
export function remarkFootnotes(this: Processor) {
  const data = this.data();
  // biome-ignore lint/suspicious/noAssignInExpressions: unified の慣例
  (data.micromarkExtensions ??= []).push(gfmFootnote());
  // biome-ignore lint/suspicious/noAssignInExpressions: unified の慣例
  (data.fromMarkdownExtensions ??= []).push(gfmFootnoteFromMarkdown());

  return (tree: Root) => {
    const definitions = new Map<string, FootnoteDefinition>();
    const order: string[] = [];

    const collect = (node: Parents) => {
      node.children = node.children.filter((child) => {
        if (child.type === "footnoteDefinition") {
          definitions.set(child.identifier, child);
          return false;
        }
        return true;
      }) as typeof node.children;
      for (const child of node.children) {
        if ("children" in child) {
          collect(child);
        }
      }
    };
    collect(tree);

    const replace = (node: Parents) => {
      node.children = node.children.map((child) => {
        if (child.type === "footnoteReference") {
          if (!order.includes(child.identifier)) {
            order.push(child.identifier);
          }
          const n = order.indexOf(child.identifier) + 1;
          return {
            type: "mdxJsxTextElement",
            name: "Fn",
            attributes: [{ type: "mdxJsxAttribute", name: "n", value: `${n}` }],
            children: [],
          } satisfies MdxJsxTextElement;
        }
        if ("children" in child) {
          replace(child);
        }
        return child;
      }) as typeof node.children;
    };
    replace(tree);

    if (order.length === 0) {
      return;
    }
    const items = order.map((identifier, i): MdxJsxFlowElement => {
      const definition = definitions.get(identifier);
      // 脚注の本文は段落で包まずに、インライン要素として展開する
      const children = (definition?.children ?? []).flatMap((child) =>
        child.type === "paragraph" ? child.children : [],
      ) as PhrasingContent[];
      return {
        type: "mdxJsxFlowElement",
        name: "FootnoteItem",
        attributes: [{ type: "mdxJsxAttribute", name: "n", value: `${i + 1}` }],
        children: children as MdxJsxFlowElement["children"],
      };
    });
    tree.children.push({
      type: "mdxJsxFlowElement",
      name: "Footnotes",
      attributes: [],
      children: items,
    });
  };
}

// remark-rehype がブロック要素間に挿入する改行のみのテキストノードを取り除く
export const rehypeRemoveNewlines = () => (tree: HastRoot) => {
  const visit = (node: HastRoot | HastRootContent) => {
    if ("children" in node) {
      node.children = node.children.filter(
        (child) => !(child.type === "text" && child.value === "\n"),
      );
      node.children.forEach(visit);
    }
  };
  visit(tree);
};
