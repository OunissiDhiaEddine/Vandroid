const rcMod = require('./resolveCommandModifiers')

/**
 * Creates a toast in the top right using YouTube UI
 * @param {string} title - The title (top text) of the toast
 * @param {string} subtitle - The subtitle (bottom text) of the toast
 * @returns {void}
 */
function toast(title, subtitle) {
    let toastCommand = {
        openPopupAction: {
            popupType: 'TOAST',
            popup: {
                overlayToastRenderer: {
                    title: {
                        simpleText: title
                    },
                    subtitle: {
                        simpleText: subtitle
                    }
                }
            }
        }
    };

    rcMod.resolveCommand(toastCommand)
}

module.exports = {
    toast
}
