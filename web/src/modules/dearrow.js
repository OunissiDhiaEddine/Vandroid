//dearrow support (https://dearrow.ajay.app/)

const xhrModifiers = require('../util/xhrModifiers')
const native = require('../native')
const configManager = require('../config')
const config = configManager.get()

const cache = {}

async function getBranding(id) {
    if (id in cache) {
        return cache[id];
    }

    let res = await native.fetchJson(`https://sponsor.ajay.app/api/branding?videoID=${id}`)
    if (res.status === 404) return null;

    if (!res.ok) throw new Error(`${res.status}`);

    let data = res.json()

    cache[id] = data;
    return data;
}

//this url doesn't exist, the android side intercepts it and gets the image from dearrow (youtube's csp only allows its own image hosts)
function getThumbnail(id) {
    return `https://i.ytimg.com/vandroid-dearrow/${id}`;
}

//feeds nest their videos in many different ways, so they're looked for everywhere
function findVideos(node, found = []) {
    if (Array.isArray(node)) {
        for (let item of node) findVideos(item, found)
    } else if (node && typeof node === 'object') {
        let tile = node.tileRenderer;
        let lockup = node.lockupViewModel; //newer format, youtube uses either

        if (tile?.contentType === 'TILE_CONTENT_TYPE_VIDEO') { //this intentionally also blocks out shorts, i don't think dearrow does shorts
            found.push({
                id: tile.contentId,
                setTitle: (title) => tile.metadata.tileMetadataRenderer.title = { simpleText: title },
                setThumbnail: (url) => tile.header.tileHeaderRenderer.thumbnail.thumbnails = [ { url, width: 1280, height: 720 } ]
            })
        } else if (lockup?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
            found.push({
                id: lockup.contentId,
                setTitle: (title) => lockup.metadata.lockupMetadataViewModel.title = { content: title },
                setThumbnail: (url) => lockup.contentImage.thumbnailViewModel.image.sources = [ { url, width: 1280, height: 720 } ]
            })
        } else {
            for (let key in node) findVideos(node[key], found)
        }
    }

    return found;
}

async function applyBranding(video) {
    try {
        let branding = await getBranding(video.id)
        if (!branding?.videoDuration) return;

        let title = branding.titles?.find(t => t.locked || t.votes >= 0)?.title
        if (title) {
            video.setTitle(title.replace(/(^|\s)>(\S)/g, '$1$2')) //strip autoformatting characters (see https://wiki.sponsor.ajay.app/w/API_Docs/DeArrow)
        }

        video.setThumbnail(getThumbnail(video.id))
    } catch (err) {
        console.error('getting and applying dearrow branding failed', err)
    }
}

module.exports = () => {
    xhrModifiers.addResponseModifier([ 'browse', 'search', 'next' ], () => config.dearrow, async (json) => {
        await Promise.all(findVideos(json).map(applyBranding))
    })
}
