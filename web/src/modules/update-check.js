//asks to update when there's a new version

const native = require('../native')
const updates = require('../util/updates')
const rcMod = require('../util/resolveCommandModifiers')
const localeProvider = require('../util/localeProvider')
const configManager = require('../config')

const close = { signalAction: { signal: 'CLOSE_POPUP' } }

function button(text, command) {
    return { compactLinkRenderer: { title: { simpleText: text }, serviceEndpoint: command } };
}

function prompt(update) {
    const strings = localeProvider.getLocale().settings.about.updates;

    rcMod.resolveCommand({
        openPopupAction: {
            popupType: 'FULLSCREEN_OVERLAY',
            uniqueId: 'vt-update',
            popup: {
                overlaySectionRenderer: {
                    overlay: {
                        overlayTwoPanelRenderer: {
                            actionPanel: {
                                overlayPanelRenderer: {
                                    header: {
                                        overlayPanelHeaderRenderer: {
                                            title: { simpleText: strings.available_title.replace('{version}', update.version) },
                                            subtitle: { simpleText: strings.available_detail }
                                        }
                                    },
                                    footer: {
                                        overlayPanelItemListRenderer: {
                                            items: [
                                                button(strings.download_latest, { signalAction: { signal: 'VT_DOWNLOAD_UPDATE' } }),
                                                button(strings.later, close)
                                            ]
                                        }
                                    }
                                }
                            },
                            backButton: {
                                buttonRenderer: { icon: { iconType: 'DISMISSAL' }, command: close }
                            }
                        }
                    },
                    dismissalCommand: close
                }
            }
        }
    })
}

module.exports = async () => {
    if (!configManager.get().update_check) return;

    await new Promise((resolve) => setTimeout(resolve, 5000)) //launching is busy enough already

    const update = await updates.check()
    if (!update) return;

    rcMod.addInputModifier((command) => {
        if (command?.signalAction?.signal !== 'VT_DOWNLOAD_UPDATE') return command;

        native.openUrl(update.url)
        return close;
    })

    await localeProvider.waitUntilAvailable()

    const interval = setInterval(() => {
        if (!document.body?.classList.contains('WEB_PAGE_TYPE_BROWSE')) return; //never over a video
        if (document.querySelector('yt-overlay-toast-renderer')) return; //toasts would cover it

        clearInterval(interval)
        prompt(update)
    }, 1000)
}
