# recstage

**Record your screen. Skip the editing.**

▶ **[Watch the 35-second video](https://youtube.com/shorts/hGM9OJ7rx6E)**

![recstage framing a screenshot on a colored background](site/preview.png)

**[Open recstage in your browser](https://lxap-dev.github.io/recstage/)**. No account, no watermark, no upload.

- **Recordings:** background, round corners, shadow and your camera in a circle are already in the video. With microphone and computer sound, if you want.
- **Screenshots:** drop one or paste it with Ctrl+V, choose the look, save it as PNG.
- **Shapes** for YouTube, Shorts and Reels, and posts: 16:9, 9:16, 1:1 and 4:5.

## Good to know

- Recording needs a computer. Phones cannot share their screen with a web page, but screenshots work there.
- You get an MP4 where the browser can write it, otherwise a WebM. Tested in Edge.
- Everything is kept in memory until you save, so very long recordings need a lot of it.
- Computer sound depends on your system and on what you share. Chrome and Edge offer it for tabs, and for the whole screen on Windows.

## Your recordings stay with you

The page has a rule that forbids it to open any connection (`connect-src 'none'`, see [index.html](site/index.html)). Your browser enforces it.

## Run it yourself

There is no build step and there are no dependencies. Serve the `site` folder with any web server, for example:

```sh
npx http-server site
```

Tests: `npm test` (Node.js 22 or newer).

[MIT](LICENSE) · made by [Lxap](https://github.com/lxap-dev)
