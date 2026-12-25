//controller support with console parity
//leanback maps gamepad codes (32768 + button index) itself, we just have to emit the key events for it

const controller = require('../util/controller')
const keys = require('../util/keys')
const shortcuts = require('../util/shortcuts')

const RIGHT_STICK_CLICK = 32779;

const customKeyCodes = { //custom mappings
    32776: 16001, //select -> volume down
    32777: 16002, //start  -> volume up
    32778: 16000  //l3     -> mute
}

module.exports = () => {
    controller.on('down', ({ code }) => {
        if (code === RIGHT_STICK_CLICK) {
            if (!shortcuts.isSettingsOpen()) window.vtOpenSettingsOverlay?.()
            return;
        }

        keys.down(customKeyCodes[code] ?? code)
    })

    controller.on('up', ({ code }) => {
        if (code !== RIGHT_STICK_CLICK) keys.up(customKeyCodes[code] ?? code)
    })
}
