//hide shorts from homepage

const xhrModifiers = require('../util/xhrModifiers')
const configManager = require('../config')
const config = configManager.get()

const shortsShelves = new Set([ 'TVHTML5_SHELF_RENDERER_TYPE_SHORTS', 'TVHTML5_SHELF_RENDERER_TYPE_SHORTS_GRID' ])

module.exports = () => {
    xhrModifiers.addResponseModifier([ 'browse' ], () => config.hide_shorts, (json) => {
        let sectionList = json.continuationContents?.sectionListContinuation || json.contents?.tvBrowseRenderer?.content?.tvSurfaceContentRenderer?.content?.sectionListRenderer;
        if (!sectionList?.contents) return;

        sectionList.contents = sectionList.contents.filter(i => !shortsShelves.has(i?.shelfRenderer?.tvhtml5ShelfRendererType))
    })
}
