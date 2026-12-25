//simulates key presses the way leanback receives them from a controller

function send(type, keyCode) {
    const event = new Event(type)
    event.keyCode = keyCode;
    document.dispatchEvent(event)
}

module.exports = {
    down: (keyCode) => send('keydown', keyCode),
    up: (keyCode) => send('keyup', keyCode)
}
