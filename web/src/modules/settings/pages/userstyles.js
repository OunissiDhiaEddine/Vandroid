const native = require('../../../native')
const configManager = require('../../../config')

let refresh = () => {}
native.on('userstyles-changed', () => refresh())

module.exports = {
    id: 'userstyles',

    title: (locale) => locale.userstyles.manage_link,
    description: (locale) => locale.userstyles.description,

    onOpen: (ctx) => {
        refresh = ctx.refresh;
    },

    rows: async (config, locale) => {
        const styles = await native.invoke('get-userstyles')
        const disabled = config.disabled_userstyles;

        return [
            styles.length === 0 && { type: 'notice', text: locale.userstyles.warn_empty },

            ...styles.map(({ filename }) => ({
                type: 'toggle',
                id: `userstyle-${filename}`,
                title: filename,
                dependsOn: 'userstyles',
                get: () => !disabled.includes(filename),
                set: (on) => configManager.set({ disabled_userstyles: on ? disabled.filter((f) => f !== filename) : [ ...disabled, filename ] })
            })),

            { type: 'button', title: locale.userstyles.add, run: () => native.invoke('add-userstyles') },
            styles.some(({ filename }) => disabled.includes(filename)) && {
                type: 'button',
                title: locale.userstyles.remove_disabled,
                run: async () => {
                    await native.invoke('remove-userstyles', { filenames: disabled })
                    configManager.set({ disabled_userstyles: [] })
                }
            }
        ];
    }
}
