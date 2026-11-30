/**
 * main.ts — 入口：在页面上下文（@grant none）安装全部替换。
 */
import { installCss } from './css.ts';
import { installFrames } from './frames.ts';
import { installHooks } from './hooks.ts';
import { exitFullscreen } from './core.ts';

const win = window;
const doc = window.document;

installHooks(win);
installFrames(win, doc);
installCss(win, doc);

// Esc 退出（模拟原生行为：无真实全屏后 Esc 不再被浏览器拦截）。
win.addEventListener(
  'keydown',
  (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && doc.fullscreenElement !== null) {
      event.preventDefault();
      exitFullscreen(doc).catch(() => {});
    }
  },
  { capture: true },
);
