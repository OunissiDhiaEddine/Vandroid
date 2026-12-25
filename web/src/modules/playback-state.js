//tells the android side when something is playing, so it can keep the screen on and (if enabled) keep playing in the background

const native = require('../native')
const configManager = require('../config')

module.exports = () => {
    const config = configManager.get()
    let last;

    function update() {
        const watching = document.body?.classList.contains('WEB_PAGE_TYPE_WATCH') || document.body?.classList.contains('WEB_PAGE_TYPE_SHORTS') //otherwise it's only a muted preview
        const playing = [ ...document.querySelectorAll('video') ].some((video) => !video.paused && !video.ended && (watching || !video.muted))
        const state = `${playing} ${config.pause_on_blur}`
        if (state === last) return;

        last = state;
        native.setPlayback(playing, !config.pause_on_blur)
    }

    //media events don't bubble, but they can be captured
    for (const event of [ 'playing', 'pause', 'ended', 'emptied', 'volumechange' ]) {
        window.addEventListener(event, update, true)
    }

    native.on('config-update', update)
}
