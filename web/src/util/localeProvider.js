const functions = require('./functions')

const locales = {
    'bs': require('../../locale/bs.json'),
    'de': require('../../locale/de.json'),
    'en': require('../../locale/en.json'),
    'es': require('../../locale/es.json'),
    'fa': require('../../locale/fa.json'),
    'fr': require('../../locale/fr.json'),
    'hr': require('../../locale/hr.json'),
    'id': require('../../locale/id.json'),
    'nl': require('../../locale/nl.json'),
    'ru': require('../../locale/ru.json'),
    'sr-Latn': require('../../locale/sr-Latn.json'),
    'sv': require('../../locale/sv.json'),
    'tr': require('../../locale/tr.json')
}

let locale;

const ready = functions.waitForCondition(() => !!window.ytcfg?.data_?.HL).then(() => {
    const lang = window.ytcfg.data_.HL;
    const translated = locales[lang] ?? locales[lang.split('-')[0]] ?? {}

    locale = functions.deepMerge(locales.en, translated) //strings that aren't translated yet stay in english
})

module.exports = {
    waitUntilAvailable: () => ready,
    getLocale: () => locale
}
