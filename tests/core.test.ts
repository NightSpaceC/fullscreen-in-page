import { beforeEach, describe, expect, it } from 'vitest';
import { exitFullscreen, getFullscreenElement, getFullscreenEnabled, requestFullscreen } from '../src/core.ts';
import { rewriteSelector, installCss, rewriteCssText } from '../src/css.ts';
import { installHooks } from '../src/hooks.ts';

beforeEach(async () => {
  document.body.innerHTML = '';
  document.querySelectorAll('style, link').forEach(el => el.remove());
  installHooks(window);
  // 用例间共享同一 document：清理上一用例残留的全屏状态。
  if (document.fullscreenElement !== null) {
    await exitFullscreen(document).catch(() => {});
  }
});

const flush = (): Promise<void> =>
  new Promise<void>(resolve => {
    setTimeout(resolve, 10);
  });

describe('rewriteSelector', () => {
  it.each([
    [':fullscreen', '.fp-fullscreen'],
    ['video:fullscreen, audio:fullscreen', 'video.fp-fullscreen, audio.fp-fullscreen'],
    ['div:not(:fullscreen) span', 'div:not(.fp-fullscreen) span'],
    ['div:is(:fullscreen):hover', 'div:is(.fp-fullscreen):hover'],
    ['div:fullscreen:hover', 'div.fp-fullscreen:hover'],
    ['div:fullscreen a', 'div.fp-fullscreen a'],
    ['div:fullscreenx', 'div:fullscreenx'], // 非标准伪类，不动
    [':-webkit-full-screen', ':-webkit-full-screen'], // 私有扩展，不动
    [':-moz-full-screen', ':-moz-full-screen'], // 私有扩展，不动
    ['.my-fullscreen', '.my-fullscreen'], // 无冒号，不动
    ['[title="a:fullscreen"]', '[title="a:fullscreen"]'], // 属性值里的字符串，不动
    ['div:fullscreen, span:fullscreen', 'div.fp-fullscreen, span.fp-fullscreen'],
    [':fullscreen:not(:fullscreen)', '.fp-fullscreen:not(.fp-fullscreen)'],
  ])('%s → %s', (input, expected) => {
    expect(rewriteSelector(input)).toBe(expected);
  });

  it('解析失败时原样返回（不干扰站点）', () => {
    const broken = 'div:fullscreen[';
    expect(rewriteSelector(broken)).toBe(broken);
  });
});

describe('requestFullscreen / exitFullscreen', () => {
  it('requestFullscreen 设置 fullscreenElement 并加类', async () => {
    const div = document.createElement('div');
    document.body.appendChild(div);
    const p = requestFullscreen(document, div);
    expect(getFullscreenElement(document)).toBeNull();
    await p;
    expect(getFullscreenElement(document)).toBe(div);
    expect(div.classList.contains('fp-fullscreen')).toBe(true);
  });

  it('祖先链获得 fp-fullscreen-ancestor，退出后清除', async () => {
    const wrap = document.createElement('div');
    const div = document.createElement('div');
    wrap.appendChild(div);
    document.body.appendChild(wrap);
    await requestFullscreen(document, div);
    expect(div.classList.contains('fp-fullscreen-ancestor')).toBe(false);
    expect(wrap.classList.contains('fp-fullscreen-ancestor')).toBe(true);
    expect(document.body.classList.contains('fp-fullscreen-ancestor')).toBe(true);
    expect(document.documentElement.classList.contains('fp-fullscreen-ancestor')).toBe(true);
    await exitFullscreen(document);
    expect(wrap.classList.contains('fp-fullscreen-ancestor')).toBe(false);
    expect(document.documentElement.classList.contains('fp-fullscreen-ancestor')).toBe(false);
  });

  it('新元素请求全屏时顶替旧元素（旧元素自动退出）', async () => {
    const a = document.createElement('div');
    const b = document.createElement('div');
    document.body.append(a, b);
    await requestFullscreen(document, a);
    await requestFullscreen(document, b);
    expect(getFullscreenElement(document)).toBe(b);
    expect(a.classList.contains('fp-fullscreen')).toBe(false);
    expect(b.classList.contains('fp-fullscreen')).toBe(true);
    await exitFullscreen(document);
    expect(b.classList.contains('fp-fullscreen')).toBe(false);
    expect(getFullscreenElement(document)).toBeNull();
  });

  it('切换全屏元素时旧元素与新元素各收到一次 fullscreenchange', async () => {
    const a = document.createElement('div');
    const b = document.createElement('div');
    document.body.append(a, b);
    await requestFullscreen(document, a);
    const targets: EventTarget[] = [];
    document.addEventListener('fullscreenchange', e => targets.push(e.target!));
    await requestFullscreen(document, b);
    expect(targets).toEqual([a, b]);
  });

  it('fullscreenchange 在元素上派发并冒泡到 document', async () => {
    const div = document.createElement('div');
    document.body.appendChild(div);
    const targets: EventTarget[] = [];
    document.addEventListener('fullscreenchange', e => targets.push(e.target!));
    await requestFullscreen(document, div);
    expect(targets).toEqual([div]);
  });

  it('退出时事件派发在旧元素上', async () => {
    const div = document.createElement('div');
    document.body.appendChild(div);
    await requestFullscreen(document, div);
    const targets: EventTarget[] = [];
    document.addEventListener('fullscreenchange', e => targets.push(e.target!));
    await exitFullscreen(document);
    expect(targets).toEqual([div]);
    expect(getFullscreenElement(document)).toBeNull();
  });

  it('fullscreenEnabled 为 false 时 reject TypeError 并派发 fullscreenerror', async () => {
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    const innerDoc = iframe.contentDocument!;
    // 无 allowfullscreen → 不可用
    expect(getFullscreenEnabled(innerDoc)).toBe(false);
    const errors: EventTarget[] = [];
    innerDoc.addEventListener('fullscreenerror', e => errors.push(e.target!));
    const el = innerDoc.createElement('div');
    innerDoc.body!.appendChild(el);
    await expect(requestFullscreen(innerDoc, el)).rejects.toThrow(TypeError);
    await flush();
    expect(errors.length).toBe(1);
    expect(getFullscreenElement(innerDoc)).toBeNull();
  });

  it('allowfullscreen iframe 内 enabled 为 true', () => {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('allowfullscreen', '');
    document.body.appendChild(iframe);
    expect(getFullscreenEnabled(iframe.contentDocument!)).toBe(true);
  });

  it('exitFullscreen 无全屏元素时 reject', async () => {
    await expect(exitFullscreen(document)).rejects.toThrow(TypeError);
  });

  it('对已是全屏元素的元素重复请求直接 resolve', async () => {
    const div = document.createElement('div');
    document.body.appendChild(div);
    await requestFullscreen(document, div);
    await expect(requestFullscreen(document, div)).resolves.toBeUndefined();
  });
});

describe('hooks', () => {
  it('Document.fullscreenElement / Element.requestFullscreen / exitFullscreen 已被替换', async () => {
    const div = document.createElement('div');
    document.body.appendChild(div);
    await div.requestFullscreen();
    expect(document.fullscreenElement).toBe(div);
    await document.exitFullscreen();
    expect(document.fullscreenElement).toBeNull();
  });

  it('ShadowRoot.fullscreenElement 返回树内元素', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = host.attachShadow({ mode: 'open' });
    const inner = document.createElement('span');
    root.appendChild(inner);
    await inner.requestFullscreen();
    expect(root.fullscreenElement).toBe(inner);
    expect(document.fullscreenElement).toBe(inner);
    await document.exitFullscreen();
    expect(root.fullscreenElement).toBeNull();
  });

  it('Document.fullscreenEnabled 反映 allowfullscreen 状态', () => {
    expect(document.fullscreenEnabled).toBe(true);
    // iframe 是独立 realm（真实浏览器与 jsdom 皆然），各自由帧内脚本实例
    // 安装 hook；帧内语义已由 core 层的 enabled 用例覆盖。
  });
});

describe('CSS rewriting integration', () => {
  it('现有 style 标签被重写', () => {
    const style = document.createElement('style');
    style.textContent = 'div:fullscreen { color: red; }';
    document.head.appendChild(style);
    installCss(window, document);
    expect(style.textContent).not.toContain(':fullscreen');
    expect(style.textContent).toContain('.fp-fullscreen');
  });

  it('后续 JS 添加的 style 标签被重写（MutationObserver）', async () => {
    installCss(window, document);
    const style = document.createElement('style');
    style.textContent = 'video:fullscreen { width: 100%; }';
    document.head.appendChild(style);
    await flush();
    expect(style.textContent).toContain('video.fp-fullscreen');
    expect(style.textContent).not.toContain(':fullscreen');
  });

  it('PostCSS 处理完整 CSS：嵌套 at-rule 与格式保留', () => {
    const css = '@media (min-width: 100px) {\n  div:fullscreen { color: red; }\n}\nspan::before { content: "x"; }\n';
    const out = rewriteCssText(css);
    expect(out).toContain('div.fp-fullscreen');
    expect(out).not.toContain(':fullscreen');
    expect(out).toContain('@media (min-width: 100px)');
    expect(out).toContain('span::before');
    expect(out).toContain('content: "x"');
  });

  it('PostCSS 解析失败时保留原文', () => {
    const broken = 'div:fullscreen { color: red; }}}}';
    expect(rewriteCssText(broken)).toBe(broken);
  });

  it('querySelector 对 :fullscreen 选择器生效（端到端）', async () => {
    installCss(window, document);
    const div = document.createElement('div');
    document.body.appendChild(div);
    await requestFullscreen(document, div);
    expect(document.querySelector('div:fullscreen')).toBe(div);
    expect(div.matches(':fullscreen')).toBe(true);
    expect(document.querySelector('div:not(:fullscreen)')).toBeNull();
    expect(div.closest(':fullscreen')).toBe(div);
  });
});

describe('state hooks', () => {
  it('onExit 收到刚退出的元素（iframe 级联退出的依据）', async () => {
    const { setStateHooks } = await import('../src/core.ts');
    const div = document.createElement('div');
    document.body.appendChild(div);
    const seen: (Element | null)[] = [];
    setStateHooks(document, {
      onEnter: () => {},
      onExit: prev => seen.push(prev),
    });
    await requestFullscreen(document, div);
    await exitFullscreen(document);
    expect(seen).toEqual([div]);
  });
});
