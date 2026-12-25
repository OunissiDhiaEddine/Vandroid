//pause video when the app is left (if enabled)
//originally, this module was made to not tell youtube when application is minimized, since stopping playback is undesirable usually
//i don't know if youtube still does this, so we still completely block their way of doing it, and implement our way of doing it as a setting

const native = require('../native')
const configManager = require('../config')
const rcMod = require('../util/resolveCommandModifiers')

module.exports = () => {
    const config = configManager.get()

    for (const event of [ 'visibilitychange', 'webkitvisibilitychange' ]) {
        document.addEventListener(event, (e) => e.stopImmediatePropagation(), true)
    }

    native.on('blur', () => {
        if (!config.pause_on_blur) return;

        rcMod.resolveCommand({
            commandMetadata: {
                webCommandMetadata: {
                    clientAction: true
                }
            },
            playerControlAction: {
                playerControlType: 'PLAYER_CONTROL_ACTION_TYPE_PAUSE',
                userInitiated: true
            }
        })
    })
}
