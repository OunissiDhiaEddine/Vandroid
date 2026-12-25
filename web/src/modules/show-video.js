//youtube's player hides the video while there's nothing to show, and only checks whether to show it again when its state
//changes. sometimes that's too early, and then the video plays with only sound until it's paused

const css = require('../util/css')

module.exports = () => {
    css.inject('show-video', 'video.vt-shown { display: block !important; top: 0 !important; }') //the player can hide it again at any time, which this overrides

    let last = null;

    function reset(video) {
        last = null;
        video.classList.remove('vt-shown')
    }

    window.addEventListener('timeupdate', ({ target: video }) => {
        const isHidden = video.style.display === 'none' && !video.parentElement?.querySelector('canvas') //360° videos are drawn on a canvas instead
        if (!isHidden) return reset(video);
        if (video.paused) return;

        //the player gets a moment to do it by itself
        if (last === null) {
            last = video.currentTime;
        } else if (video.currentTime !== last) {
            video.classList.add('vt-shown')
        }
    }, true)

    for (const event of [ 'emptied', 'ended' ]) {
        window.addEventListener(event, ({ target }) => reset(target), true)
    }
}
