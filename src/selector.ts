/**
 * selector.ts — 基于 css-selector-parser 的选择器重写。
 *
 * 把标准伪类 :fullscreen 精确替换为类 .fp-fullscreen（只匹配标准伪类，
 * 不匹配任何私有扩展）。解析失败时原样返回，绝不干扰站点。
 */

import { createParser, render } from 'css-selector-parser';

import { fpClass } from '@/core.js';

const parseSelector = createParser({ syntax: 'progressive' });

interface PseudoClassItem {
  type: 'PseudoClass';
  name: string;
  argument?: unknown;
}

type AnyNode = Record<string, unknown>;

/** 深度遍历 AST 中所有可替换的伪类项（含 :not/:is/:has/:where 的参数选择器） */
const walkSelectorAst = (node: AnyNode, visit: (pseudo: PseudoClassItem) => PseudoClassItem): void => {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (typeof node !== 'object' || node === null) return;
  const { items } = node;
  if (Array.isArray(items)) {
    for (const [index, raw] of items.entries()) {
      const item = raw as AnyNode;
      if (item.type === 'PseudoClass') {
        items[index] = visit(item as unknown as PseudoClassItem);
        walkSelectorAst((items[index] as AnyNode).argument as AnyNode, visit);
      } else if (item.type === 'PseudoElement') {
        walkSelectorAst(item.argument as AnyNode, visit);
      }
    }
  }
  const { rules } = node;
  if (Array.isArray(rules)) {
    for (const rule of rules) walkSelectorAst(rule as AnyNode, visit);
  }
  walkSelectorAst(node.nestedRule as AnyNode, visit);
  walkSelectorAst(node.argument as AnyNode, visit);
};

const replaceFullscreenPseudo = (pseudo: PseudoClassItem): PseudoClassItem => {
  if (pseudo.name.toLowerCase() === 'fullscreen') {
    return { type: 'ClassName', name: fpClass } as unknown as PseudoClassItem;
  }
  return pseudo;
};

/**
 * 重写选择器：:fullscreen → .fp-fullscreen。
 * 解析失败（站点用了我们 parser 不认识的语法）时原样返回。
 */
const rewriteSelector = (selector: string): string => {
  if (!/:fullscreen/iu.test(selector)) return selector;
  try {
    const ast = parseSelector(selector);
    walkSelectorAst(ast as unknown as AnyNode, replaceFullscreenPseudo);
    return render(ast);
  } catch {
    return selector;
  }
};

export { rewriteSelector };
