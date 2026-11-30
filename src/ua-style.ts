/**
 * ua-style.ts — 从 Chromium fullscreen.css 移植并改造的 UA 样式表。
 *
 * 改造点：
 * 1. :-webkit-full-screen → .fp-fullscreen，:-webkit-full-screen-ancestor →
 *    .fp-fullscreen-ancestor。
 * 2. 原生全屏靠 top layer + UA 的 position:fixed 生效；页面内全屏需要自己
 *    铺满视口，故主类补上 position:fixed / inset:0 / width / height。
 * 3. video/audio 的 position:relative 是为原生媒体全屏 layer 服务，页面内
 *    场景改为跟随主类的 fixed。
 */
export const uaStyle = `
/* --- 主类：铺满视口 --- */
.fp-fullscreen {
    position: fixed !important;
    left: 0 !important;
    top: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    margin: 0 !important;
    width: 100% !important;
    height: 100% !important;
    min-width: 0 !important;
    max-width: none !important;
    min-height: 0 !important;
    max-height: none !important;
    z-index: 2147483647 !important;
    background-color: white;
}

/* --- 祖先链复位（对应 :root:-webkit-full-screen-ancestor 等） --- */
html.fp-fullscreen-ancestor {
    overflow: hidden !important;
}

.fp-fullscreen-ancestor:not(iframe) {
    z-index: auto !important;
    position: static !important;
    opacity: 1 !important;
    transform: none !important;
    -webkit-mask: none !important;
    clip: none !important;
    -webkit-filter: none !important;
    transition: none !important;
    -webkit-box-reflect: none !important;
    -webkit-perspective: none !important;
    -webkit-transform-style: flat !important;
}

/* --- 媒体元素 --- */
video.fp-fullscreen, audio.fp-fullscreen {
    background-color: transparent !important;
    left: 0 !important;
    top: 0 !important;
    margin: 0 !important;
    min-width: 0 !important;
    max-width: none !important;
    min-height: 0 !important;
    max-height: none !important;
    width: 100% !important;
    height: 100% !important;
    flex: 1 !important;
    display: block !important;
    transform: none !important;
}

img.fp-fullscreen {
    width: auto;
    height: 100%;
    max-width: 100%;
}

/* --- iframe（协作场景：iframe 元素被父帧标记为 fp-fullscreen） --- */
iframe.fp-fullscreen {
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    min-width: 0 !important;
    max-width: none !important;
    min-height: 0 !important;
    max-height: none !important;
}
`;
