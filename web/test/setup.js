//the globals the page modules expect, with a stand-in for the android side

function setup({ config = {}, info = {}, fetch = () => ({ status: 404, body: '' }) } = {}) {
    for (const path of Object.keys(require.cache)) {
        if (path.includes('/web/src/') || path.includes('/web/locale/')) delete require.cache[path];
    }

    const calls = []
    const listeners = {}

    class FakeXHR extends EventTarget {
        static responses = {}
        #text = ''
        readyState = 0;
        status = 0;
        responseType = ''
        get responseText() { return this.#text; }
        get response() { return this.#text; }
        open(method, url) { this.url = url; }
        send() {
            queueMicrotask(() => {
                this.#text = FakeXHR.responses[this.url]
                this.readyState = 4;
                this.status = 200;
                this.dispatchEvent(new Event('load'))
            })
        }
    }

    globalThis.location = { href: 'https://www.youtube.com/tv', origin: 'https://www.youtube.com', search: '' }
    globalThis.CSSStyleSheet = class { replaceSync() {} }
    globalThis.document = {
        adoptedStyleSheets: [],
        addEventListener: () => {},
        querySelectorAll: () => [],
        getElementById: () => null,
        dispatchEvent: (event) => calls.push([ event.type, event.keyCode ])
    }
    globalThis.window = {
        XMLHttpRequest: FakeXHR,
        addEventListener: (type, listener) => (listeners[type] ??= []).push(listener),
        VandroidNative: {
            info: () => JSON.stringify({ version: '1.0.0', deviceName: 'Test', display: [ 1920, 1080 ], hardwareCodecs: [ 'vp9' ], hasGamepad: true, ...info }),
            readConfig: () => JSON.stringify(config),
            writeConfig: (text) => calls.push([ 'writeConfig', JSON.parse(text) ]),
            invoke: (id, method, args) => queueMicrotask(() => globalThis.window.__vandroid.resolve(id, null, fetch(JSON.parse(args).url)))
        }
    }

    return { calls, FakeXHR, emitDom: (type, event) => listeners[type]?.forEach((listener) => listener(event)), emit: (event, data) => globalThis.window.__vandroid.emit(event, data) };
}

function request(url) {
    return new Promise((resolve) => {
        const xhr = new window.XMLHttpRequest()
        xhr.addEventListener('load', () => resolve(xhr.responseText))
        xhr.open('POST', url)
        xhr.send()
    });
}

module.exports = { setup, request }
