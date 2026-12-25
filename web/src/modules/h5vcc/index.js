const native = require('../../native')
const DialServer = require('./dial')
const deeplinks = require('../../util/deeplink')
const tabs = require('../../util/tabs')
const configManager = require('../../config')
const config = configManager.get()

function getDefaultTabLink() {
    let existingTabs = tabs.ids;
    let disabledTabs = new Set(config.disabled_tabs)
    let availableTabs = existingTabs.filter(t => !disabledTabs.has(t))

    let defaultTab = availableTabs.includes('home') ? 'home' : availableTabs.find(t => tabs.browseIds[t])
    if (!defaultTab) {
        defaultTab = 'home'
    }

    let browseId = tabs.browseIds[defaultTab]
    return browseId ? `https://www.youtube.com/tv?c=${browseId}` : null;
}

function getMaxResolution() {
    let resolutions = [ '256x144', '426x240', '640x360', '854x480', '1280x720', '1920x1080', '2560x1440', '3840x2160', '7680x4320' ]
    let [ screenWidth, screenHeight ] = native.info.display;

    for (let i = 0; i < resolutions.length; i++) {
        let [ width, height ] = resolutions[i].split('x').map(Number)
        if (screenWidth <= width && screenHeight <= height) return resolutions[i];
    }

    return `${screenWidth}x${screenHeight}`;
}

function createOnDeepLink() {
    let listeners = []
    let pending = [] //deeplinks that arrived before leanback called addListener

    function callListener(listener, deeplink) {
        try {
            listener(deeplink)
        } catch (err) {
            console.error('[h5vcc] Deeplink listener failed', err)
        }
    }

    native.on('deeplink', (link) => {
        const deeplink = deeplinks.normalize(link)

        if (listeners.length === 0) {
            pending.push(deeplink)
            return;
        }

        for (let listener of listeners) {
            callListener(listener, deeplink)
        }
    })

    return {
        addListener: (listener) => {
            listeners.push(listener)
            while (pending.length > 0) {
                callListener(listener, pending.shift())
            }
        }
    };
}

module.exports = () => {
    const maxResolution = getMaxResolution()

    window.h5vcc = {
        dial: { DialServer },
        runtime: {
            initialDeepLink: native.info.deeplink ? deeplinks.normalize(native.info.deeplink) : getDefaultTabLink(),
            onDeepLink: createOnDeepLink()
        },
        system: {
            getVideoContainerSizeOverride: () => { //unlock high res
                return config.unlock_resolution ? '7680x4320' : maxResolution;
            },
            userOnExitStrategy: 0,
            exit: () => native.exit()
        }
    }

    if (config.device_discoverability) return DialServer.start();
}
