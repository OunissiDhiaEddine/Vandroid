//mouse controls, for when it's docked

const keys = require('../util/keys')
const shortcuts = require('../util/shortcuts')

module.exports = () => {
    const BACK = 32769;
    const UP = 32780;
    const DOWN = 32781;
    const LEFT = 32782;
    const RIGHT = 32783;

    const wheelThrottle = 100;

    let hideTimeout;

    const mouseUsed = (e) => {
        if (e.pointerType !== 'mouse') return;

        document.documentElement.style.cursor = 'default'
        clearTimeout(hideTimeout)
        hideTimeout = setTimeout(() => document.documentElement.style.cursor = 'none', 3000)
    }

    let wheelThrottled = false;

    //same as leanback's wheel handling, but better and less buggy for us
    window.addEventListener('wheel', (e) => {
        e.preventDefault()
        e.stopPropagation()

        if (shortcuts.isSettingsOpen() || wheelThrottled) return;

        let keyCode;
        if (e.deltaY) {
            keyCode = e.deltaY < 0 ? UP : DOWN;
        } else if (e.deltaX) {
            keyCode = e.deltaX < 0 ? LEFT : RIGHT; //leanback doesn't do horizontal scrolling at all by default, we do
        } else {
            return;
        }

        keys.down(keyCode)
        keys.up(keyCode)

        wheelThrottled = true;
        setTimeout(() => wheelThrottled = false, wheelThrottle)
    }, { passive: false, capture: true })

    //right click to go back
    window.addEventListener('mousedown', (e) => {
        if (e.button === 2) {
            keys.down(BACK)
            setTimeout(() => keys.up(BACK), 50)
        }
    })

    window.addEventListener('pointermove', mouseUsed, true)
    window.addEventListener('pointerdown', mouseUsed, true)
    window.addEventListener('pointerup', mouseUsed, true)
}
