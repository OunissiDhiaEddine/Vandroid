//settings are owned by the page, the android side only stores the json

const native = require('./native')

const defaults = {
    volume: 100, //video volume (0-100)
    adblock: true, //block ads
    sponsorblock: false, //enable sponsorblock
    sponsorblock_skip_sponsor: true,
    sponsorblock_skip_selfpromo: false,
    sponsorblock_skip_interaction: false,
    sponsorblock_skip_intro: false,
    sponsorblock_skip_outro: false,
    sponsorblock_skip_preview: false,
    sponsorblock_skip_hook: false,
    sponsorblock_skip_filler: false,
    dearrow: false, //replaces titles and thumbnails with more accurate and less sensationalized versions from a crowdsourced database (https://dearrow.ajay.app/)
    dislikes: false, //readds youtube dislikes via https://www.returnyoutubedislike.com/
    remove_super_resolution: false, //block "super resolution" (ai upscaled qualities)
    hide_shorts: false, //hide youtube shorts from homepage
    disabled_tabs: [], //disabled guide tabs
    block_continue_watching: false, //blocks the "Video paused. Continue watching?" prompt that appears after being idle for a while
    h264ify: false, //enable codec blocking feature
    h264ify_disable_webm: true, //when h264ify is enabled, block webm container streams
    h264ify_disable_vp8: true, //when h264ify is enabled, block vp8 streams
    h264ify_disable_vp9: true, //when h264ify is enabled, block vp9 streams
    h264ify_disable_av1: true, //when h264ify is enabled, block av1 streams
    unlock_resolution: false, //unlock resolution past display resolution
    hardware_decoding: true, //only offer youtube the codecs the device has a hardware decoder for
    low_memory_mode: false, //enables env_isLimitedMemory
    features_enabled: false, //whether or not the extended features are enabled
    music_mode_feature: false, //whether or not the music mode *feature* is enabled
    music_mode: false, //whether or not music mode *itself* is enabled
    ultrawide_feature: false, //whether or not to expand the interface via css to fill ultrawide displays
    remaining_time_feature: false, //whether or not to show videos remaining playback time
    pause_on_blur: true, //pause when leaving the app or turning the screen off, otherwise it keeps playing in the background
    default_guest_mode: false, //automatically enter guest mode on launch
    userstyles: false, //whether or not to enable custom CSS injection
    disabled_userstyles: [], //array of filenames that are disabled
    touch_overlay: !native.info.hasGamepad, //whether or not to show the on-screen controls when the screen is touched. handhelds have real buttons already
    swap_ab: false, //swap a and b, for controllers with a nintendo layout
    device_discoverability: true, //whether or not to enable DIAL support
    update_check: true, //whether or not to look for a new version on launch
    screensaver_enabled: false, //whether or not to enable the inactivity dimmer screensaver
    screensaver_timeout: 5, //inactivity time in minutes before dimming
    screensaver_dim_percentage: 75 //percentage to dim the screen (e.g. 75 = 75% dark)
}

function read() {
    try {
        return JSON.parse(native.readConfig()) ?? {};
    } catch (err) {
        console.error('[config] Stored config is not valid, using the defaults', err)
        return {};
    }
}

const config = { ...defaults, ...read() } //modules hold on to this object, so it's always updated in place

function set(changes) {
    Object.assign(config, changes)
    native.writeConfig(JSON.stringify(config))
    native.emit('config-update', config)
}

module.exports = {
    get: () => config,
    set
}
