/**
 * css.ts — CSS 侧的透明替换。
 *
 * 1. 注入改造后的 UA 样式表；
 * 2. 重写 selector 文本里的 :fullscreen（含前缀变体）→ .fp-fullscreen；
 *    覆盖对象：
 *    - 现有及后续新增的 <style> 内容（MutationObserver）
 *    - <link rel=stylesheet>：同源 / CORS 可 fetch 时替换为等价 <style>，
 *      否则放弃（罕见情形，不破坏站点）
 *    - 涉及选择器的 DOM API（querySelector / matches / closest 等）
 */
import { uaStyle } from './ua-style.ts';

const styleId = 'fp-inpage-ua-style';

/* ------------------------------ 选择器重写 -------------------------------- */

/**
 * 匹配 :fullscreen / :fullscreen-ancestor 及带浏览器前缀的变体
 * （:-webkit-full-screen 等）。前瞻断言保证已替换的类名不重复处理。
 */
const pseudoRe = /:((?:-[a-z]+-)?full(?:screen|-screen))(-ancestor)?(?=[\s,{[]|::|$|[)>+~*:#.])/giu;

const rewriteSelector = (selector: string): string => selector.replace(pseudoRe, (_match, _name: string, ancestor?: string) => (typeof ancestor === 'string' ? '.fp-fullscreen-ancestor' : '.fp-fullscreen'));

const rewriteCssText = (css: string): string =>
  // CSS 文本层面不做词法解析：:fullscreen 仅在选择器里合法，全文替换
  // 的误伤率可忽略。
  rewriteSelector(css);

const containsFullscreenPseudo = (s: string): boolean => /(?:-[a-z]+-)?full(?:screen|-screen)/iu.test(s);

/* -------------------------------- 注入 UA --------------------------------- */

const injectUaStyle = (doc: Document): void => {
  if (doc.getElementById(styleId) !== null) return;
  const style = doc.createElement('style');
  style.id = styleId;
  style.textContent = uaStyle;
  doc.head.appendChild(style);
};

/* ------------------------------ CSSOM 重写 -------------------------------- */

const rewriteRuleList = (rules: CSSRuleList, depth = 0): void => {
  if (depth > 10) return;
  for (const rule of Array.from(rules) as (CSSRule & {
    selectorText?: string;
    cssRules?: CSSRuleList;
  })[]) {
    try {
      if (typeof rule.selectorText === 'string' && containsFullscreenPseudo(rule.selectorText)) {
        const rewritten = rewriteSelector(rule.selectorText);
        if (rewritten !== rule.selectorText) {
          rule.selectorText = rewritten;
        }
      }
      // 运行时跨源样式表的 cssRules 可为 null，TS 类型未体现，故显式判断。
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (rule.cssRules !== null && typeof rule.cssRules !== 'undefined' && rule.cssRules.length > 0) {
        rewriteRuleList(rule.cssRules, depth + 1);
      }
    } catch {
      // 跨源样式表等场景：不可访问就跳过，绝不干扰站点。
    }
  }
};

const rewriteSheet = (sheet: CSSStyleSheet): void => {
  try {
    rewriteRuleList(sheet.cssRules);
  } catch {
    /* ignore */
  }
};

const noop = (): void => {};

const processLinkElement = (link: HTMLLinkElement): void => {
  if ('fpRewritten' in link.dataset) return;
  // 先标记，避免 fetch 回写循环。
  link.dataset.fpRewritten = '1';
  const href = link.getAttribute('href');
  if (href === null) return;
  // 晚加载的样式表：load 后其 sheet 才可访问（若 CORS 允许）。
  link.addEventListener('load', () => {
    if (link.sheet !== null) rewriteSheet(link.sheet);
  });
  fetch(link.href, { mode: 'cors', credentials: 'omit' })
    .then((res): Promise<string> => {
      if (!res.ok) return Promise.reject(new Error(String(res.status)));
      return res.text();
    })
    .then(text => {
      if (!containsFullscreenPseudo(text)) return;
      if (!link.isConnected || link.sheet !== null) return; // 已被站点改动，放弃
      // 跨源不可读但可 fetch 的样式表：替换为等价的内联 <style>。
      const style = link.ownerDocument.createElement('style');
      style.setAttribute('data-fp-rewritten-link', link.href);
      style.textContent = rewriteCssText(text);
      link.replaceWith(style);
    })
    .catch(noop); // fetch 失败（无 CORS 等）：保留原 link，不影响站点。
};

const processStyleElement = (style: HTMLStyleElement): void => {
  const text = style.textContent;
  if (!containsFullscreenPseudo(text)) return;
  const rewritten = rewriteCssText(text);
  if (rewritten !== text) {
    style.textContent = rewritten;
  }
};

const processStyleSheetElement = (el: Element): void => {
  if (el instanceof HTMLStyleElement) {
    processStyleElement(el);
  } else if (el instanceof HTMLLinkElement) {
    processLinkElement(el);
  }
};

/** 扫描当前文档中所有样式载体 */
const scanDocumentStyles = (doc: Document): void => {
  doc.querySelectorAll('style, link[rel~="stylesheet"]').forEach(processStyleSheetElement);
};

/* --------------------------- MutationObserver ------------------------------ */

const installStyleObserver = (doc: Document): MutationObserver => {
  const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
      if (m.type === 'childList') {
        m.addedNodes.forEach(node => {
          if (!(node instanceof Element)) return;
          if (node instanceof HTMLStyleElement || node instanceof HTMLLinkElement) {
            processStyleSheetElement(node);
          }
          node.querySelectorAll('style, link[rel~="stylesheet"]').forEach(processStyleSheetElement);
        });
        if (m.target instanceof HTMLStyleElement) {
          processStyleElement(m.target);
        }
      } else if (m.type === 'characterData') {
        const parent = m.target.parentElement;
        if (parent instanceof HTMLStyleElement) processStyleElement(parent);
      }
    }
  });
  observer.observe(doc, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  return observer;
};

/* --------------------------- 选择器 API hook ------------------------------- */

const rewriteSelectorArgs = (args: unknown[]): unknown[] => {
  if (args.length > 0 && typeof args[0] === 'string' && containsFullscreenPseudo(args[0])) {
    return [rewriteSelector(args[0]), ...args.slice(1)];
  }
  return args;
};

const patchSelectorMethod = (proto: object, name: string): void => {
  const descriptor = Object.getOwnPropertyDescriptor(proto, name);
  const original = descriptor?.value;
  if (typeof original !== 'function') return;
  const selectorApi = function selectorApi(this: unknown, ...args: unknown[]): unknown {
    return original.apply(this, rewriteSelectorArgs(args));
  };
  Object.defineProperty(proto, name, {
    value: selectorApi,
    writable: true,
    configurable: true,
  });
};

const installSelectorHooks = (win: typeof window): void => {
  const targets: [object, string][] = [
    [win.Document.prototype, 'querySelector'],
    [win.Document.prototype, 'querySelectorAll'],
    [win.Element.prototype, 'querySelector'],
    [win.Element.prototype, 'querySelectorAll'],
    [win.Element.prototype, 'matches'],
    [win.Element.prototype, 'closest'],
    [win.DocumentFragment.prototype, 'querySelector'],
    [win.DocumentFragment.prototype, 'querySelectorAll'],
  ];
  for (const [proto, name] of targets) {
    patchSelectorMethod(proto, name);
  }
};

/* -------------------------------- 总装 ------------------------------------ */

const installCss = (win: typeof window, doc: Document): void => {
  injectUaStyle(doc);
  scanDocumentStyles(doc);
  installStyleObserver(doc);
  installSelectorHooks(win);
};

export { rewriteSelector, containsFullscreenPseudo, injectUaStyle, installCss };
