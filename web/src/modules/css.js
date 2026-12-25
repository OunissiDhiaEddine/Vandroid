//apply the css patches

const css = require('../util/css')
const functions = require('../util/functions')

//youtube's caption font system internally expects cobalt/leanback to bundle these fonts with it
const captionFonts = 'https://fonts.googleapis.com/css2?family=Carrois+Gothic+SC&family=Cutive+Mono&family=Dancing+Script:wght@400;700&family=Handlee&family=Marcellus+SC&family=PT+Mono&family=PT+Sans+Caption:wght@400;700&family=PT+Serif+Caption:ital@0;1&display=swap'

module.exports = async () => {
    css.inject('patches', require('../style.css'))

    await functions.waitForCondition(() => !!document.head)
    document.head.appendChild(functions.el('link', { rel: 'stylesheet', href: captionFonts }))
}
