//runs at document start, before any of youtube's own scripts

if (location.host === 'www.youtube.com' && location.pathname === '/tv' && window.VandroidNative) {
    require('./util/viewport')
    require('./util/trustedTypes')

    const xhrModifiers = require('./util/xhrModifiers')
    xhrModifiers.block() //it makes an xhr request pretty fast as soon as it loads, so fast that some modules don't have time to modify it...

    const modules = {
        'adblock': require('./modules/adblock'),
        'bedrock-networking': require('./modules/bedrock-networking'),
        'block-continue-watching': require('./modules/block-continue-watching'),
        'block-sign-in-popup': require('./modules/block-sign-in-popup'),
        'controller-support': require('./modules/controller-support'),
        'css': require('./modules/css'),
        'dearrow': require('./modules/dearrow'),
        'default-guest-mode': require('./modules/default-guest-mode'),
        'disable-direct-sign-in': require('./modules/disable-direct-sign-in'),
        'encryption-notice': require('./modules/encryption-notice'),
        'fix-voice': require('./modules/fix-voice'),
        'guide-tabs': require('./modules/guide-tabs'),
        'h264ify': require('./modules/h264ify'),
        'h5vcc': require('./modules/h5vcc'),
        'hide-shorts': require('./modules/hide-shorts'),
        'keybinds': require('./modules/keybinds'),
        'leanback-settings': require('./modules/leanback-settings'),
        'low-memory-mode': require('./modules/low-memory-mode'),
        'media-capabilities': require('./modules/media-capabilities'),
        'mouse': require('./modules/mouse'),
        'music-mode': require('./modules/music-mode'),
        'pause-on-blur': require('./modules/pause-on-blur'),
        'playback-state': require('./modules/playback-state'),
        'remaining-time': require('./modules/remaining-time'),
        'remove-super-resolution': require('./modules/remove-super-resolution'),
        'return-youtube-dislike': require('./modules/return-youtube-dislike'),
        'screensaver': require('./modules/screensaver'),
        'show-video': require('./modules/show-video'),
        'settings': require('./modules/settings'),
        'speed-control': require('./modules/speed-control'),
        'sponsorblock': require('./modules/sponsorblock'),
        'support-webp': require('./modules/support-webp'),
        'touch-support': require('./modules/touch-support'),
        'ultrawide': require('./modules/ultrawide'),
        'update-check': require('./modules/update-check'),
        'userstyles': require('./modules/userstyles'),
        'voice-privacy-notice': require('./modules/voice-privacy-notice'),
        'volume-control': require('./modules/volume-control')
    }

    for (const [ name, run ] of Object.entries(modules)) {
        const failed = (err) => console.error(`module ${name} experienced failure while loading`, err)

        try {
            Promise.resolve(run()).catch(failed)
        } catch (err) {
            failed(err)
        }
    }

    xhrModifiers.unblock()
}
