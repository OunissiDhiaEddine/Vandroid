<div align="center">

<img src="docs/icon.svg" width="112" alt="">

# Vandroid

**YouTube for TV, on your Android handheld.** Full controller support, no ads, and an APK smaller than most photos.

[**Download the latest APK**](https://github.com/OunissiDhiaEddine/Vandroid/releases/latest/download/Vandroid.apk)

<img src="docs/video.jpg" alt="A video playing in Vandroid, with the player controls open">

</div>

The YouTube app on handhelds like the Retroid Pocket 5 is made for fingers. Vandroid gives you the interface YouTube makes for consoles and TVs instead, which is made for a controller, and adds the features that make VacuumTube great on desktop.

Vandroid is an Android fork of [VacuumTube](https://github.com/shy1132/VacuumTube) by [shy](https://github.com/shy1132), and most of what it does is their work. It is not a custom YouTube client: it opens the official TV interface in Android's own WebView and improves it from there.

## Features

- **Controller support** for built-in and external controllers, read natively by Android. D-pad, sticks, triggers, everything
- **Ad blocking** for videos, feeds and Shorts
- **SponsorBlock**, **DeArrow** and **Return YouTube Dislike**
- **Hide Shorts**, and choose which tabs are in the sidebar
- **Cast from your phone**: Vandroid shows up in the YouTube app on the same Wi-Fi
- **Background playback** and an audio-only **Music Mode**
- **Open and share links** from other apps straight into Vandroid
- **Screen dimmer** for OLED screens, for when a video is paused
- **Custom CSS**, codec filtering, remaining time, ultrawide support, touch controls, voice search and more

### Light on your battery

- It only plays formats your device can decode in hardware. The Snapdragon 865 has no AV1 decoder, for example, so Vandroid asks YouTube for VP9 instead of burning CPU on it
- Videos are streamed at the resolution of your screen, not higher
- When you leave the app, everything is frozen, unless you want it to keep playing
- No bundled browser, no libraries it doesn't need, no analytics

## Installing

1. Download [Vandroid.apk](https://github.com/OunissiDhiaEddine/Vandroid/releases/latest/download/Vandroid.apk) on your device and open it
2. Allow installing from your browser if Android asks
3. To sign in, scan the QR code with your phone

It needs Android 8 or newer. If it says that Android System WebView is too old, update that from the Play Store.

To open YouTube links in Vandroid by default, turn them on in Android's settings under **Apps > Vandroid > Open by default**.

## Controls

| Button | Action |
| --- | --- |
| D-pad / left stick | Navigate, seek |
| A | Select, hold for more options |
| B | Back |
| Y | Search |
| L1 / R1 | Previous / next video |
| L2 / R2 | Rewind / fast forward |
| Start / Select | Volume up / down |
| L3 (left stick click) | Mute |
| **R3 (right stick click)** | **Vandroid settings** |

If A and B feel the wrong way around, turn on **Swap A and B** in *Controls & Devices*.

<details>
<summary>Keyboard shortcuts</summary>

| Key | Action |
| --- | --- |
| `Ctrl+O` | Vandroid settings |
| `Shift+Enter` | Hold select |
| `+` / `-` / `M` | Volume up / down / mute |
| `D` / `A` / `P` | Faster / slower / toggle playback speed |
| `C` | Captions |
| `R` | Toggle remaining time |
| `Ctrl+Shift+C` | Copy the video's link |

</details>

## Settings

Click the right stick anywhere, or go to YouTube's own settings and pick Vandroid at the top. Everything except ad blocking, hardware decoding, casting, pausing in the background and the update check is off until you turn it on.

SponsorBlock, DeArrow and Return YouTube Dislike ask their own servers about the videos you see, and only when they're on. The update check asks GitHub for the latest version once per launch, and Vandroid asks you to update when there is one.

## Building

You need JDK 17 or newer, Node.js 20 or newer, and the Android SDK.

```sh
git clone https://github.com/OunissiDhiaEddine/Vandroid
cd Vandroid
./gradlew assembleDebug
```

The APK ends up in `app/build/outputs/apk/debug`. Release builds (`./gradlew assembleRelease`) are signed if there's a `keystore.properties` with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`.

- `app/` is the Android side: the WebView, controller input, casting and background playback
- `web/` is what runs inside the page: ad blocking, the settings menu and every other feature. Run its tests with `npm ci && npm test` in there

## Credits

Vandroid exists because of [VacuumTube](https://github.com/shy1132/VacuumTube) by [shy](https://github.com/shy1132) and its contributors, who made nearly everything in `web/`. If you're on Windows, macOS or Linux, use that.

Thanks also to [SponsorBlock](https://sponsor.ajay.app), [DeArrow](https://dearrow.ajay.app), [Return YouTube Dislike](https://returnyoutubedislike.com) and [h264ify](https://github.com/erkserkserks/h264ify).

Vandroid is not affiliated with YouTube or Google. [MIT licensed](LICENSE), like VacuumTube.

## Screenshots

| | |
| --- | --- |
| ![Browsing with a controller](docs/browse.jpg) | ![Vandroid settings](docs/settings.jpg) |
| ![Search results with DeArrow's titles and thumbnails](docs/dearrow.jpg) | ![Choosing which SponsorBlock segments to skip](docs/sponsorblock.jpg) |
