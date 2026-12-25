//injects custom Vandroid settings button into the youtube settings page (and removes an irrelevant option from youtube settings)

const jsonMod = require('../util/jsonModifiers')
const rcMod = require('../util/resolveCommandModifiers')
const localeProvider = require('../util/localeProvider')
const functions = require('../util/functions')

function createSettingButtonRenderer(title, summary, button, callback) {
    return {
        settingActionRenderer: {
            title: {
                runs: [ { text: title } ]
            },
            summary: {
                runs: [ { text: summary } ]
            },
            actionButton: {
                buttonRenderer: {
                    text: {
                        runs: [ { text: button } ]
                    },
                    navigationEndpoint: {
                        vtCallback: callback
                    }
                }
            }
        }
    };
}

module.exports = async () => {
    await localeProvider.waitUntilAvailable()
    await functions.waitForCondition(() => !!window.ytcfg)

    let isKids = window.ytcfg.data_.INNERTUBE_CLIENT_NAME === 'TVHTML5_FOR_KIDS' //if you enter/exit kids mode, the page reloads (and therefore, the preload modules re-inject), so this is fine to do non-dynamically
    let locale = localeProvider.getLocale()

    rcMod.addInputModifier((input) => {
        if (!input.vtCallback) return input;

        input.vtCallback()
        return false;
    })

    jsonMod.addModifier((json) => {
        if (json?.items?.[0]?.settingCategoryCollectionRenderer) {
            for (let item of json.items) {
                let category = item.settingCategoryCollectionRenderer;

                /*
                if you're on an in-house browser (like steel or cobalt), this shows the license for the browser
                in this case, it'd show cobalt's license since we use a cobalt user agent
                in situations where it runs outside of an in-house browser, it simply doesn't send the "Credits" button in the get_settings response
                since we can't change the user agent, we have to remove it manually
                */
                category.items = category.items.filter(c => c.settingReadOnlyItemRenderer?.itemId !== 'ABOUT_OPEN_SOURCE_LICENSES') //this line looks really bad out of context
            }

            if (isKids) return json; //don't show Vandroid settings/donate in youtube kids

            json.items[0].settingCategoryCollectionRenderer.title = { //doesn't have a label by default
                runs: [
                    { text: 'YouTube' }
                ]
            }

            //Vandroid entry point
            json.items.unshift(
                {
                    settingCategoryCollectionRenderer: {
                        categoryId: 'SETTINGS_CAT_VANDROID_OVERLAY',
                        focused: false,
                        items: [
                            createSettingButtonRenderer(
                                locale.settings.generic.title,
                                locale.settings.generic.description,
                                locale.settings.generic.button_label,
                                () => window.vtOpenSettingsOverlay?.()
                            )
                        ],
                        title: {
                            runs: [
                                { text: 'Vandroid' }
                            ]
                        }
                    }
                }
            )
        }

        return json;
    })
}
