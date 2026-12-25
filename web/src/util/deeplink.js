//turns every kind of video link into one leanback understands

function normalize(link) {
    let url;
    try {
        url = new URL(link)
    } catch {
        return link;
    }

    const parts = url.pathname.split('/').filter(Boolean)
    let videoId = null;

    if (url.hostname === 'youtu.be') {
        videoId = parts[0]
    } else if ([ 'shorts', 'live', 'embed', 'v' ].includes(parts[0])) {
        videoId = parts[1]
    }

    if (videoId) {
        url.pathname = '/watch'
        url.searchParams.set('v', videoId)
    }

    return `https://www.youtube.com${url.pathname}${url.search}`;
}

module.exports = { normalize }
