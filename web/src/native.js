//the bridge between the page and the android side (Bridge.kt)

const bridge = window.VandroidNative;
const listeners = {}
const pending = new Map()
let nextId = 1;

function on(event, listener) {
    (listeners[event] ??= []).push(listener)
}

function emit(event, data) {
    for (const listener of listeners[event] ?? []) {
        try {
            listener(data)
        } catch (err) {
            console.error(`[native] ${event} listener failed`, err)
        }
    }
}

//called by the android side
window.__vandroid = {
    emit,
    resolve(id, error, value) {
        const call = pending.get(id)
        pending.delete(id)

        if (error) {
            call?.reject(new Error(error))
        } else {
            call?.resolve(value)
        }
    }
}

//runs a method on the android side without blocking the page
function invoke(method, args = {}) {
    return new Promise((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject })
        bridge.invoke(id, method, JSON.stringify(args))
    });
}

//requests to other services go through the android side, since youtube's csp doesn't allow the page to reach them
async function fetchJson(url) {
    const { status, body } = await invoke('fetch', { url })
    return { status, ok: status >= 200 && status < 300, json: () => JSON.parse(body) };
}

module.exports = {
    info: JSON.parse(bridge.info()), //{ version, deviceName, androidVersion, deeplink, display: [ width, height ], hardwareCodecs, hasGamepad }
    readConfig: () => bridge.readConfig(),
    writeConfig: (text) => bridge.writeConfig(text),
    setPlayback: (playing, background) => bridge.setPlayback(playing, background),
    exit: () => bridge.exit(),
    on,
    emit,
    invoke,
    fetchJson,
    openUrl: (url) => invoke('open-url', { url })
}
