/**
 * frames.ts — 跨帧协作：iframe 内元素请求全屏时，子帧通知父帧；父帧把对应
 * <iframe> 元素标记为父文档的 fullscreen 元素（从而铺满父视口），并级联
 * 通知更上层。父帧退出时反向通知子帧退出。
 *
 * 协议（postMessage，marker 校验，只信任直接父帧与直接子帧）：
 *   子→父  { marker, type: 'enter' | 'exit-from-child' }
 *   父→子  { marker, type: 'exit-from-father' }
 */

import { exitFullscreen, getFullscreenElement, requestFullscreen, setStateHooks } from '@/core.js';
import logger from '@/utils/logger.js';

const log = logger.child({ module: 'frames' });

const fpMsgMarker = 'fullscreen-in-page';

interface FpMessage {
  marker: typeof fpMsgMarker;
  type: 'enter' | 'exit-from-child' | 'exit-from-father';
}

const isFpMessage = (data: unknown): data is FpMessage => {
  if (typeof data !== 'object' || data === null) return false;
  const record = data as { marker?: unknown; type?: unknown };
  return record.marker === fpMsgMarker && typeof record.type === 'string';
};

const findChildFrame = (doc: Document, source: MessageEventSource | null): HTMLIFrameElement | null => {
  if (source === null) return null;
  for (const frame of Array.from(doc.querySelectorAll('iframe'))) {
    if (frame.contentWindow === source) return frame;
  }
  return null;
};

const catchIgnore = (): void => {};

const installFrames = (win: typeof window, doc: Document): void => {
  const { parent } = win;
  const hasParent = parent !== win;

  /* ---------------- 本帧全屏状态变化 → 级联 ---------------- */
  setStateHooks(doc, {
    onEnter() {
      // 本帧自身有父帧：通知父帧把本帧的 iframe 标记为全屏（级联向上）。
      if (hasParent) parent.postMessage({ marker: fpMsgMarker, type: 'enter' }, '*');
    },
    onExit(prevEl) {
      if (hasParent) parent.postMessage({ marker: fpMsgMarker, type: 'exit-from-child' }, '*');
      // 本帧退出时，反向通知由子帧触发的全屏一并退出。
      if (prevEl instanceof HTMLIFrameElement && prevEl.contentWindow !== null) {
        prevEl.contentWindow.postMessage({ marker: fpMsgMarker, type: 'exit-from-father' }, '*');
      }
    },
  });

  /* ---------------- 接收消息 ---------------- */
  win.addEventListener('message', (event: MessageEvent): void => {
    if (!isFpMessage(event.data)) return;

    if (event.source === parent) {
      // 父→子：要求本帧退出全屏。
      log.debug({ type: event.data.type }, 'message from parent');
      if (event.data.type === 'exit-from-father' && getFullscreenElement(doc) !== null) {
        exitFullscreen(doc).catch(catchIgnore);
      }
      return;
    }

    // 子→父：找到 contentWindow 匹配的 iframe，将其作为本帧的全屏元素。
    const iframe = findChildFrame(doc, event.source);
    if (iframe === null) {
      log.debug({ type: event.data.type }, 'child message from unknown frame, ignored');
      return;
    }
    log.debug({ type: event.data.type, frame: iframe.id || 'anonymous' }, 'message from child frame');
    if (event.data.type === 'enter') {
      if (getFullscreenElement(doc) !== iframe) requestFullscreen(doc, iframe).catch(catchIgnore);
    } else if (event.data.type === 'exit-from-child') {
      if (getFullscreenElement(doc) === iframe) exitFullscreen(doc).catch(catchIgnore);
    }
  });
};

export { installFrames, fpMsgMarker };
