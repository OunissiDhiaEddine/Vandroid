const test = require('node:test')
const assert = require('node:assert/strict')
const { setup, request } = require('./setup')

const feed = JSON.stringify({ contents: { items: [ { adSlotRenderer: {} }, { tileRenderer: { contentId: 'a' } }, { nested: [ { tileRenderer: { contentType: 'TILE_CONTENT_TYPE_VIDEO_AD' } } ] } ] } })

test('ads are removed from feeds', async () => {
    const { FakeXHR } = setup()
    require('../src/modules/adblock')()
    FakeXHR.responses['/youtubei/v1/browse?prettyPrint=false'] = feed;

    assert.deepEqual(JSON.parse(await request('/youtubei/v1/browse?prettyPrint=false')), { contents: { items: [ { tileRenderer: { contentId: 'a' } }, { nested: [] } ] } })
})

test('responses are left alone when nothing wants to change them', async () => {
    const { FakeXHR } = setup({ config: { adblock: false } })
    require('../src/modules/adblock')()
    FakeXHR.responses['/youtubei/v1/browse'] = feed;
    FakeXHR.responses['/other'] = 'not json'

    assert.equal(await request('/youtubei/v1/browse'), feed)
    assert.equal(await request('/other'), 'not json')
})

test('dearrow replaces titles and thumbnails in both of youtube\'s formats', async () => {
    const { FakeXHR } = setup({
        config: { dearrow: true },
        fetch: () => ({ status: 200, body: JSON.stringify({ videoDuration: 60, titles: [ { title: '>iPhone review', votes: 1, locked: false } ] }) })
    })
    require('../src/modules/dearrow')()
    FakeXHR.responses['/youtubei/v1/search'] = JSON.stringify([
        { tileRenderer: { contentType: 'TILE_CONTENT_TYPE_VIDEO', contentId: 'a', metadata: { tileMetadataRenderer: {} }, header: { tileHeaderRenderer: { thumbnail: {} } } } },
        { lockupViewModel: { contentType: 'LOCKUP_CONTENT_TYPE_VIDEO', contentId: 'b', metadata: { lockupMetadataViewModel: {} }, contentImage: { thumbnailViewModel: { image: {} } } } }
    ])

    const [ { tileRenderer: tile }, { lockupViewModel: lockup } ] = JSON.parse(await request('/youtubei/v1/search'))
    assert.equal(tile.metadata.tileMetadataRenderer.title.simpleText, 'iPhone review')
    assert.equal(tile.header.tileHeaderRenderer.thumbnail.thumbnails[0].url, 'https://i.ytimg.com/vandroid-dearrow/a')
    assert.equal(lockup.metadata.lockupMetadataViewModel.title.content, 'iPhone review')
    assert.equal(lockup.contentImage.thumbnailViewModel.image.sources[0].url, 'https://i.ytimg.com/vandroid-dearrow/b')
})

test('one failing modifier does not affect the others', async (t) => {
    t.mock.method(console, 'error', () => {})
    const { FakeXHR } = setup()
    const xhrModifiers = require('../src/util/xhrModifiers')
    xhrModifiers.addResponseModifier([ 'guide' ], () => true, () => { throw new Error('broken') })
    xhrModifiers.addResponseModifier([ 'guide' ], () => true, async (json) => { json.changed = true; })
    FakeXHR.responses['/youtubei/v1/guide'] = '{}'

    assert.equal(await request('/youtubei/v1/guide'), '{"changed":true}')
})

test('video ads are removed from player responses', () => {
    const { parse } = JSON;
    try {
        setup()
        require('../src/modules/adblock')()
        assert.deepEqual(JSON.parse('{"adPlacements":[1],"adSlots":[1],"playerAds":[1],"videoDetails":{}}'), { adPlacements: [], adSlots: [], playerAds: [], videoDetails: {} })
    } finally {
        JSON.parse = parse;
    }
})

test('buttons become key presses, with extra ones for volume', () => {
    const { calls, emit } = setup()
    require('../src/modules/controller-support')()

    for (const button of [ 0, 9 ]) {
        emit('button', [ button, true, false ])
        emit('button', [ button, false, false ])
    }

    assert.deepEqual(calls, [ [ 'keydown', 32768 ], [ 'keyup', 32768 ], [ 'keydown', 16002 ], [ 'keyup', 16002 ] ])
})

test('swapping a and b only affects controllers, and never leaves a button stuck', () => {
    const { calls, emit } = setup({ config: { swap_ab: true } })
    require('../src/modules/controller-support')()

    emit('button', [ 0, true, false ])
    require('../src/config').get().swap_ab = false;
    emit('button', [ 0, false, false ])
    require('../src/config').get().swap_ab = true;
    emit('button', [ 1, true, true ])
    emit('button', [ 1, false, true ])

    assert.deepEqual(calls, [ [ 'keydown', 32769 ], [ 'keyup', 32769 ], [ 'keydown', 32769 ], [ 'keyup', 32769 ] ])
})

test('only codecs with a hardware decoder are offered', () => {
    const load = (config) => {
        setup({ config })
        window.matchMedia = () => ({ matches: false })
        globalThis.MediaSource = { isTypeSupported: () => true }
        require('../src/modules/media-capabilities')()
        return (codec) => MediaSource.isTypeSupported(`video/webm; codecs="${codec}"; width=1920`);
    }

    const filtered = load({})
    assert.equal(filtered('vp09.00.51.08'), true)
    assert.equal(filtered('avc1.640028'), true)
    assert.equal(filtered('av01.0.09M.08'), false)
    assert.equal(load({ hardware_decoding: false })('av01.0.09M.08'), true)
})

test('a playing video that youtube left hidden is shown', () => {
    const { emitDom } = setup()
    require('../src/modules/show-video')()

    const classes = new Set()
    const video = { paused: false, currentTime: 1, style: { display: 'none' }, classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) } }
    const play = (changes = {}) => {
        Object.assign(video, changes)
        video.currentTime += 0.25;
        emitDom('timeupdate', { target: video })
        return classes.has('vt-shown');
    }

    assert.equal(play(), false) //not right away
    assert.equal(play(), true)
    assert.equal(play({ style: { display: '' } }), false) //the player did it by itself
    play({ style: { display: 'none' } })
    assert.equal(play(), true)
    emitDom('emptied', { target: video })
    assert.equal(classes.size, 0)
    assert.equal(play({ paused: true }), false)
    play({ paused: false, parentElement: { querySelector: () => ({}) } })
    assert.equal(play(), false) //360° video
})

test('settings missing from the stored config use the defaults', () => {
    setup({ config: { volume: 40 } })
    const config = require('../src/config').get()
    assert.equal(config.volume, 40)
    assert.equal(config.adblock, true)
    assert.equal(config.touch_overlay, false)
})

test('every kind of video link opens the video', () => {
    const { normalize } = require('../src/util/deeplink')
    const expected = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'

    assert.equal(normalize('https://youtu.be/dQw4w9WgXcQ'), expected)
    assert.equal(normalize('https://m.youtube.com/watch?v=dQw4w9WgXcQ'), expected)
    assert.equal(normalize('https://youtube.com/shorts/dQw4w9WgXcQ'), expected)
    assert.equal(normalize('https://www.youtube.com/live/dQw4w9WgXcQ?t=5'), 'https://www.youtube.com/watch?t=5&v=dQw4w9WgXcQ')
})

test('updates are found by comparing version numbers', async () => {
    setup({
        info: { version: '1.9.0' },
        fetch: () => ({ status: 200, body: JSON.stringify({ tag_name: 'v1.10.0', html_url: 'page', assets: [ { name: 'Vandroid.apk', browser_download_url: 'apk' } ] }) })
    })

    const updates = require('../src/util/updates')
    assert.deepEqual(await updates.check(), { version: '1.10.0', url: 'apk' })
    assert.equal(updates.isNewer('1.9.0', '1.9.0'), false)
    assert.equal(updates.isNewer('1.8.9', '1.9.0'), false)
})

test('translations only have strings that are used', () => {
    const en = require('../locale/en.json')
    const check = (partial, base, path) => {
        for (const [ key, value ] of Object.entries(partial)) {
            assert.ok(key in base, `${path}.${key} isn't in en.json`)
            if (typeof value === 'object') check(value, base[key], `${path}.${key}`)
        }
    }

    for (const file of require('fs').readdirSync(`${__dirname}/../locale`)) check(require(`../locale/${file}`), en, file)
})
