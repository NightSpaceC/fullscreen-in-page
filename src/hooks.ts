/**
 * hooks.ts — 劫持 Fullscreen API 入口。
 *
 * 脚本运行于页面上下文，直接改 prototype 即可让站点代码感知。
 * 每个帧（每个 realm）由各自的脚本实例安装。
 */

import { exitFullscreen as exitFullscreenCore, getFullscreenElement, getFullscreenEnabled, getRootFullscreenElement, requestFullscreen as requestFullscreenCore } from '@/core.js';
import logger from '@/utils/logger.js';

const log = logger.child({ module: 'hooks' });

const installHooks = (win: typeof window): void => {
  /* ---- Element.requestFullscreen() ---- */
  Object.defineProperty(win.Element.prototype, 'requestFullscreen', {
    value: function requestFullscreen(this: Element, _options?: FullscreenOptions): Promise<void> {
      return requestFullscreenCore(this.ownerDocument, this);
    },
    writable: true,
    configurable: true,
  });

  /* ---- Document.exitFullscreen() ---- */
  Object.defineProperty(win.Document.prototype, 'exitFullscreen', {
    value: function exitFullscreen(this: Document): Promise<void> {
      return exitFullscreenCore(this);
    },
    writable: true,
    configurable: true,
  });

  /* ---- Document.fullscreenElement ---- */
  Object.defineProperty(win.Document.prototype, 'fullscreenElement', {
    get: function get(this: Document) {
      return getFullscreenElement(this);
    },
    configurable: true,
  });

  /* ---- Document.fullscreenEnabled ---- */
  Object.defineProperty(win.Document.prototype, 'fullscreenEnabled', {
    get: function get(this: Document) {
      return getFullscreenEnabled(this);
    },
    configurable: true,
  });

  /* ---- ShadowRoot.fullscreenElement ---- */
  Object.defineProperty(win.ShadowRoot.prototype, 'fullscreenElement', {
    get: function get(this: ShadowRoot) {
      return getRootFullscreenElement(this);
    },
    configurable: true,
  });

  log.debug('Fullscreen API hooks installed');
};

export { installHooks };
