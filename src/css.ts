/**
 * css.ts — CSS 侧的透明替换。
 *
 * 1. 注入改造后的 UA 样式表（ua-style.css）；
 * 2. 用 PostCSS 解析完整 CSS、css-selector-parser 解析选择器，把标准伪类
 *    :fullscreen 精确替换为 .fp-fullscreen。覆盖对象：
 *    - 现有及后续新增的 <style> 内容（MutationObserver）
 *    - <link rel=stylesheet>：同源 / CORS 可 fetch 时替换为等价 <style>，
 *      否则放弃（罕见情形，不破坏站点）
 *    - 涉及选择器的 DOM API（querySelector / matches / closest 等）
 */

import postcss from 'postcss';

import { rewriteSelector } from '@/selector.js';
import logger from '@/utils/logger.js';

import uaStyle from '@/assets/ua-style.css?raw';

const log = logger.child({ module: 'css' });

const styleId = 'fullscreen-in-page-ua-style';

/* -------------------------------- 注入 UA --------------------------------- */

const injectUaStyle = (doc: Document): void => {
  if (doc.getElementById(styleId) !== null) return;
  const style = doc.createElement('style');
  style.id = styleId;
  style.textContent = uaStyle;
  doc.head.appendChild(style);
  log.info('UA stylesheet injected');
};

/* ------------------------------ CSSOM 重写 -------------------------------- */

const rewriteRuleList = (rules: CSSRuleList, depth = 0): void => {
  if (depth > 10) return;
  for (const rule of Array.from(rules) as (CSSRule & {
    selectorText?: string;
    cssRules?: CSSRuleList;
  })[]) {
    try {
      if (typeof rule.selectorText === 'string' && /:fullscreen/iu.test(rule.selectorText)) {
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

/* --------------------------- CSS 文本重写（PostCSS） ----------------------- */

const rewriteCssText = (css: string): string => {
  try {
    const root = postcss.parse(css);
    root.walkRules(rule => {
      const rewritten = rewriteSelector(rule.selector);
      if (rewritten !== rule.selector) {
        rule.selector = rewritten;
      }
    });
    return root.toString();
  } catch (error) {
    log.warn({ error }, 'PostCSS failed to parse stylesheet, keeping original');
    return css; // PostCSS 解析失败：保留原文，不干扰站点。
  }
};

const containsFullscreenPseudo = (css: string): boolean => /:fullscreen/iu.test(css);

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
      log.debug({ href: link.href }, 'cross-origin stylesheet replaced with rewritten inline style');
    })
    .catch((error: unknown) => {
      log.debug({ href: link.href, error }, 'stylesheet fetch failed, keeping original link');
    });
};

const processStyleElement = (style: HTMLStyleElement): void => {
  const text = style.textContent;
  if (!containsFullscreenPseudo(text)) return;
  const rewritten = rewriteCssText(text);
  if (rewritten !== text) {
    style.textContent = rewritten;
    log.debug('style element rewritten');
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
  if (args.length > 0 && typeof args[0] === 'string' && /:fullscreen/iu.test(args[0])) {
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

/**
 * document-start 时 doc.head 可能为 null（此前会导致 appendChild 抛异常、
 * 中断 main.ts 后续装配，Esc 监听因此失效）。此处把依赖 DOM 结构的部分
 * 推迟到 head 可用时执行；选择器 API hook 不依赖 DOM，立即安装。
 */
const installCss = (win: typeof window, doc: Document): void => {
  installSelectorHooks(win);
  log.debug('selector API hooks installed');

  const installDomParts = (): void => {
    try {
      injectUaStyle(doc);
      scanDocumentStyles(doc);
      installStyleObserver(doc);
    } catch (error) {
      log.error({ error }, 'CSS install failed');
    }
  };

  // document-start 时 head 可能为 null（TS 类型未体现），此分支即为此情形。
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (doc.head !== null) {
    installDomParts();
    return;
  }
  log.debug('document.head is null at document-start, deferring CSS install');
  const onReady = (): void => {
    doc.removeEventListener('readystatechange', onReady);
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (doc.head !== null) {
      installDomParts();
    } else {
      setTimeout(installDomParts, 0);
    }
  };
  doc.addEventListener('readystatechange', onReady);
  doc.addEventListener('DOMContentLoaded', onReady, { once: true });
};

export { rewriteSelector, containsFullscreenPseudo, rewriteCssText, injectUaStyle, installCss };
