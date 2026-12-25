//about page, opened from the header's "?" button

const native = require('../../../native')
const updates = require('../../../util/updates')

let refresh = () => {}
let status = 'idle' //idle, checking, current, available, error
let update = null;

async function checkForUpdates() {
    status = 'checking'
    refresh()

    try {
        update = await updates.check()
        status = update ? 'available' : 'current'
    } catch (err) {
        console.error('[About] Failed to check for updates', err)
        status = 'error'
    }
}

//the notice and button text for each status
function updateStatus(strings) {
    const fill = (text) => text.replace('{version}', update?.version ?? native.info.version)

    switch (status) {
        case 'checking': return { tone: 'info', title: strings.checking_title, text: strings.checking_detail, button: strings.checking_button };
        case 'current': return { tone: 'success', title: strings.current_title, text: fill(strings.current_detail), button: strings.check_again };
        case 'available': return { tone: 'warning', title: fill(strings.available_title), text: strings.available_detail, button: strings.download_latest };
        case 'error': return { tone: 'error', title: strings.error_title, text: strings.error_detail, button: strings.try_again };
        default: return { tone: 'info', title: strings.idle_title, text: strings.idle_detail, button: strings.check_now };
    }
}

module.exports = {
    id: 'about',

    icon: require('../../../../assets/icon.svg'),
    title: 'Vandroid',
    crumb: (locale) => locale.about.title,
    description: (locale) => locale.about.description,
    badge: (locale) => locale.about.version.replace('{version}', native.info.version),

    onOpen: (ctx) => {
        refresh = ctx.refresh;
    },

    sections: (config, locale) => {
        const about = locale.about;
        const notice = updateStatus(about.updates)

        return [
            {
                rows: [
                    { type: 'notice', tone: notice.tone, title: notice.title, text: notice.text },
                    {
                        type: 'button', id: 'update-action', title: notice.button, disabled: status === 'checking',
                        run: () => status === 'available' ? native.openUrl(update.url) : checkForUpdates()
                    }
                ]
            },
            {
                rows: [
                    { type: 'info', title: about.device_label, value: native.info.deviceName },
                    { type: 'info', title: 'Android', value: native.info.androidVersion },
                    { type: 'info', title: 'WebView', value: native.info.webViewVersion }
                ]
            },
            {
                rows: [
                    { type: 'button', title: about.view_github, run: () => native.openUrl(`https://github.com/${updates.repo}`) },
                    { type: 'button', title: about.latest_releases, run: () => native.openUrl(`https://github.com/${updates.repo}/releases/latest`) }
                ]
            }
        ];
    }
}
