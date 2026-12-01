/**
 * core.ts — 页面内全屏状态机。
 *
 * 每个文档维护一个「fullscreen 元素」，切换时同步 fp-fullscreen /
 * fp-fullscreen-ancestor 类，并按规范派发 fullscreenchange / fullscreenerror。
 */

import logger from '@/utils/logger.js';

export const fpClass = 'fp-fullscreen';
export const fpAncestorClass = 'fp-fullscreen-ancestor';

const log = logger.child({ module: 'core' });

interface StateHooks {
  /** 进入全屏后回调（本帧），el 为新 fullscreen 元素 */
  onEnter: (el: Element) => void;
  /** 退出全屏后回调（本帧），prevEl 为刚退出的元素 */
  onExit: (prevEl: Element | null) => void;
}

const fullscreenElements = new WeakMap<Document, Element | null>();
const transitionQueued = new WeakSet<Document>();
const pendingTransitions = new WeakMap<Document, { el: Element | null; resolve: () => void }>();
const hooksMap = new WeakMap<Document, StateHooks>();

/* ---------------------------------- 查询 ---------------------------------- */

const getFullscreenElement = (doc: Document): Element | null => fullscreenElements.get(doc) ?? null;

/**
 * ShadowRoot.fullscreenElement 的语义：文档的 fullscreen 元素位于本 shadow
 * tree 内时返回它，否则 null。
 */
const getRootFullscreenElement = (root: ShadowRoot): Element | null => {
  const el = getFullscreenElement(root.ownerDocument);
  if (el !== null && el.getRootNode() === root) return el;
  return null;
};

/* ------------------------------ fullscreenEnabled ------------------------- */

const frameAllowsFullscreen = (frame: Element): boolean => {
  if (frame.hasAttribute('allowfullscreen')) return true;
  const attr = frame.getAttribute('allow');
  return attr !== null && attr.split(/\s+/u).includes('fullscreen');
};

/**
 * 模拟原生语义：沿 frameElement 链检查每个祖先 iframe 都允许 fullscreen。
 * 顶层文档恒为 true。
 */
const getFullscreenEnabled = (doc: Document): boolean => {
  let d: Document | null = doc;
  // TS 认为 d 不可能为 null（ownerDocument 类型未体现可空性），运行时防御判断。
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  while (d !== null) {
    // frameElement 在 window 上，不在 Document 上；defaultView 可为 null。
    const win = d.defaultView;
    const fe: Element | null = win === null ? null : win.frameElement;
    if (fe === null) return true;
    if (!frameAllowsFullscreen(fe)) return false;
    d = fe.ownerDocument;
  }
  return true;
};

/* -------------------------------- 类同步 ---------------------------------- */

const addClasses = (el: Element): void => {
  el.classList.add(fpClass);
  // 祖先链复位：内层全屏元素可能被低显示优先级的层叠上下文包裹
  // （transform / filter / opacity 等会产生新上下文的祖先），不清除
  // 就无法覆盖页面其它元素。对应 Chromium 的 :-webkit-full-screen-ancestor。
  let parent = el.parentElement;
  while (parent !== null) {
    parent.classList.add(fpAncestorClass);
    parent = parent.parentElement;
  }
};

const removeClasses = (el: Element): void => {
  el.classList.remove(fpClass);
  let parent = el.parentElement;
  while (parent !== null) {
    parent.classList.remove(fpAncestorClass);
    parent = parent.parentElement;
  }
};

/* -------------------------------- 事件 ------------------------------------ */

type FullscreenEventType = 'fullscreenchange' | 'fullscreenerror';

// 规范：事件派发在发生转换的元素上并冒泡到 document；元素已脱离文档时直接
// 派发在 document 上。只派发一次。
const fireFullscreenEvent = (type: FullscreenEventType, el: Element | null, doc: Document): void => {
  if (el !== null && el.isConnected) {
    el.dispatchEvent(new Event(type, { bubbles: true }));
  } else {
    doc.dispatchEvent(new Event(type, { bubbles: true }));
  }
};

/* ------------------------------ 状态切换 ---------------------------------- */

const setStateHooks = (doc: Document, hooks: StateHooks): void => {
  hooksMap.set(doc, hooks);
};

const describeEl = (el: Element): string => {
  const { id } = el;
  const cls = el.className && typeof el.className === 'string' ? `.${el.className.split(/\s+/u).join('.')}` : '';
  return `${el.tagName.toLowerCase()}${id !== '' ? `#${id}` : ''}${cls}`;
};

const applyTransition = (doc: Document, newEl: Element | null): void => {
  const oldEl = getFullscreenElement(doc);
  if (oldEl === newEl) return;
  if (oldEl !== null) removeClasses(oldEl);
  if (newEl !== null) addClasses(newEl);
  fullscreenElements.set(doc, newEl);

  // 旧元素退出、新元素进入，二者都发生了转换：各派发一次（规范对链上
  // 每个转换的元素都追加 fullscreenchange）。
  if (oldEl !== null && oldEl !== newEl) fireFullscreenEvent('fullscreenchange', oldEl, doc);
  if (newEl !== null) fireFullscreenEvent('fullscreenchange', newEl, doc);
  const hooks = hooksMap.get(doc);
  if (newEl !== null) hooks?.onEnter(newEl);
  else hooks?.onExit(oldEl);
  log.debug({ entering: newEl === null ? null : describeEl(newEl), exiting: oldEl === null ? null : describeEl(oldEl) }, 'fullscreen transition applied');
};

const queueTransition = (doc: Document, newEl: Element | null): Promise<void> =>
  new Promise(resolve => {
    if (transitionQueued.has(doc)) {
      // 已有待执行的切换：更新目标，统一在队列里生效。
      pendingTransitions.set(doc, { el: newEl, resolve });
      return;
    }
    transitionQueued.add(doc);
    pendingTransitions.set(doc, { el: newEl, resolve });
    setTimeout(() => {
      transitionQueued.delete(doc);
      if (pendingTransitions.has(doc)) {
        const pending = pendingTransitions.get(doc);
        pendingTransitions.delete(doc);
        if (typeof pending !== 'undefined') {
          applyTransition(doc, pending.el);
          pending.resolve();
        }
      }
    }, 0);
  });

/* ------------------------------ 入口操作 ---------------------------------- */

const rejectError = (doc: Document, el: Element | null): Promise<never> => {
  setTimeout(() => {
    fireFullscreenEvent('fullscreenerror', el, doc);
  }, 0);
  const error = new TypeError('Fullscreen request denied (in-page fullscreen is disabled for this document)');
  log.warn({ target: el === null ? null : describeEl(el) }, 'fullscreen request rejected');
  return Promise.reject(error);
};

/** Element.requestFullscreen() 的核心实现 */
const requestFullscreen = (doc: Document, el: Element): Promise<void> => {
  if (!el.isConnected || el.ownerDocument !== doc) {
    log.warn({ target: describeEl(el), connected: el.isConnected }, 'requestFullscreen: element not connected');
    return rejectError(doc, el);
  }
  if (!getFullscreenEnabled(doc)) {
    log.warn({ target: describeEl(el) }, 'requestFullscreen: fullscreen disabled for this document');
    return rejectError(doc, el);
  }
  if (getFullscreenElement(doc) === el) {
    return Promise.resolve();
  }
  log.debug({ target: describeEl(el) }, 'requestFullscreen queued');
  return queueTransition(doc, el);
};

/** Document.exitFullscreen() 的核心实现 */
const exitFullscreen = (doc: Document): Promise<void> => {
  const el = getFullscreenElement(doc);
  if (el === null) {
    log.warn('exitFullscreen: no fullscreen element');
    const error = new TypeError('Failed to exit fullscreen: document has no fullscreen element');
    return Promise.reject(error);
  }
  return queueTransition(doc, null);
};

export { getFullscreenElement, getRootFullscreenElement, getFullscreenEnabled, setStateHooks, requestFullscreen, exitFullscreen };
