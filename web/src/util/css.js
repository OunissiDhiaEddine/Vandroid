//injects css with constructable stylesheets, which always apply after youtube's own and aren't blocked by its csp

const sheets = new Map()

function apply(remove, add) {
    document.adoptedStyleSheets = [ ...document.adoptedStyleSheets.filter((sheet) => sheet !== remove), ...(add ? [ add ] : []) ]
}

function inject(id, text) {
    let sheet = sheets.get(id)
    if (!sheet) {
        sheet = new CSSStyleSheet()
        sheets.set(id, sheet)
        apply(null, sheet)
    }

    sheet.replaceSync(text)
}

function remove(id) {
    apply(sheets.get(id))
    sheets.delete(id)
}

module.exports = {
    inject,
    delete: remove
}
