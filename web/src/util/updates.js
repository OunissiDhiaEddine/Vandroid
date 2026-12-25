const native = require('../native')

const repo = 'OunissiDhiaEddine/Vandroid'

function isNewer(version, current) {
    const [ a, b ] = [ version, current ].map((v) => v.split('.').map(Number))
    for (let i = 0; i < 3; i++) {
        if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
    }

    return false;
}

//resolves to { version, url } if there's a newer version, or null
async function check() {
    const res = await native.fetchJson(`https://api.github.com/repos/${repo}/releases/latest`)
    if (res.status === 404) return null; //no releases
    if (!res.ok) throw new Error(`${res.status}`);

    const release = res.json()
    const version = release.tag_name.replace(/^v/, '')
    if (!isNewer(version, native.info.version)) return null;

    return { version, url: release.assets.find((asset) => asset.name.endsWith('.apk'))?.browser_download_url ?? release.html_url };
}

module.exports = {
    repo,
    isNewer,
    check
}
