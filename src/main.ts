/**
 * main.ts — 入口：在页面上下文安装全部替换。
 *
 * 装配顺序刻意安排：Esc 监听最先注册（不依赖任何 DOM 结构，且不能被
 * installCss 的失败牵连）；hooks / frames 随后；CSS 侧依赖 head 存在，
 * document-start 时 head 可能为 null，由 css.ts 自行延迟到可用时机。
 */

import { exitFullscreen } from '@/core.js';
import { installCss } from '@/css.js';
import { installFrames } from '@/frames.js';
import { installHooks } from '@/hooks.js';
import logger from '@/utils/logger.js';

const win = window;
const doc = window.document;
const log = logger.child({ module: 'main' });

// Esc 退出（模拟原生行为：无真实全屏后 Esc 不再被浏览器拦截）。
// keydown 之外补 keyup 兜底：部分站点的键盘处理会 stopPropagation，
// 挡不住时 keyup 仍可能到达。两个监听都幂等，重复触发无害。
const handleEscape = (event: KeyboardEvent): void => {
  if (event.key !== 'Escape' || doc.fullscreenElement === null) return;
  event.preventDefault();
  log.debug('esc pressed, exiting fullscreen');
  exitFullscreen(doc).catch(() => {});
};
win.addEventListener('keydown', handleEscape, { capture: true });
win.addEventListener('keyup', handleEscape, { capture: true });

installHooks(win);
installFrames(win, doc);
installCss(win, doc);

log.info('installed (page context)');
