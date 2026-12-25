//leanback is made for tvs, so the page is laid out as a 1080p one and the webview scales it to the display
//without this it'd be laid out for the handful of css pixels a small high density screen has

const { display: [ width, height ] } = require('../native').info

const meta = document.createElement('meta')
meta.name = 'viewport'
meta.content = `width=${Math.max(1920, Math.round(1080 * width / height))}, user-scalable=no`

function add() {
    if (!document.head) return false;
    document.head.prepend(meta)
    return true;
}

if (!add()) {
    new MutationObserver((records, observer) => add() && observer.disconnect()).observe(document, { childList: true, subtree: true })
}

//once it's scaled, one of the page's pixels is one of the display's
//youtube multiplies by the real ratio otherwise, and streams 4k to a 1080p display
Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => 1 })
