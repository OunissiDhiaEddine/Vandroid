//tells the user when there's a new version

const updates = require('../util/updates')
const ui = require('../util/ui')
const localeProvider = require('../util/localeProvider')
const configManager = require('../config')

module.exports = async () => {
    if (!configManager.get().update_check) return;

    await new Promise((resolve) => setTimeout(resolve, 15000)) //launching is busy enough already

    const update = await updates.check()
    if (!update) return;

    await localeProvider.waitUntilAvailable()
    ui.toast('Vandroid', localeProvider.getLocale().settings.about.updates.available_title.replace('{version}', update.version))
}
