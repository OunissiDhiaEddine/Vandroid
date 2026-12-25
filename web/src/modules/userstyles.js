//custom CSS styles

const native = require('../native')
const configManager = require('../config')
const css = require('../util/css')

let injected = []

async function apply() {
    const config = configManager.get()
    const styles = config.userstyles ? await native.invoke('get-userstyles') : []

    injected.forEach(css.delete)
    injected = []

    for (const style of styles) {
        if (config.disabled_userstyles.includes(style.filename)) continue;

        const id = `userstyle-${style.filename}`
        css.inject(id, style.css)
        injected.push(id)
    }
}

module.exports = () => {
    const config = configManager.get()
    const getState = () => JSON.stringify([ config.userstyles, config.disabled_userstyles ])
    let state = getState()

    native.on('config-update', () => {
        if (getState() === state) return;

        state = getState()
        apply()
    })

    native.on('userstyles-changed', apply)

    return apply();
}
