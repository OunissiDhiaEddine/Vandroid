/*
controller input, read by the android side (Gamepad.kt) and sent here as button indexes

controller keycodes are 32768 + button index, which is compatible with what youtube expects (starboard keycodes)
the sticks are read as virtual buttons past the standard gamepad's:
17-20: left stick up, down, left, right
21-24: right stick up, down, left, right
*/

const native = require('../native')
const configManager = require('../config')

const config = configManager.get()

const A = 32768;
const B = 32769;
const buttonRepeatInterval = 100;
const buttonRepeatDelay = 500;

const listeners = { down: [], up: [] }
const held = new Map() //button index -> the code it was pressed as, so changing swap_ab while a button is held can't get it stuck
let repeatTimer;

function emit(type, code) {
    for (const listener of listeners[type]) {
        listener({ code })
    }
}

function getCode(button, system) {
    const code = 32768 + button;
    if (config.swap_ab && !system) {
        if (code === A) return B;
        if (code === B) return A;
    }

    return code;
}

function stopRepeat() {
    clearTimeout(repeatTimer)
}

function startRepeat(code, delay) {
    repeatTimer = setTimeout(() => {
        emit('down', code)
        startRepeat(code, buttonRepeatInterval)
    }, delay)
}

//system is true for buttons that aren't on a controller (android's back button, a tv remote), which are never swapped
native.on('button', ([ button, down, system ]) => {
    const id = `${button}${system}`
    stopRepeat()

    if (down) {
        const code = getCode(button, system)
        held.set(id, code)
        emit('down', code)
        startRepeat(code, buttonRepeatDelay)
    } else if (held.has(id)) {
        const code = held.get(id)
        held.delete(id)
        emit('up', code)
    }
})

module.exports = {
    on: (type, listener) => listeners[type].push(listener)
}
