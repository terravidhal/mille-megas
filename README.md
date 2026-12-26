<p align="center"><img src="docs/captures/home-desktop-en.png" alt="Mille Megas home page" width="880"></p>

# Mille Megas

Paste a link, get the file. No ads, no trackers, no account.

Mille Megas is a web tool for saving publicly available media. You paste a link,
pick video, audio or muted video, and the file lands in the tray.

**Website: [millemegas.terravidhal.me](https://millemegas.terravidhal.me)** (English and French)

*En français : Mille Mégas enregistre le fichier d'un média public à partir d'un simple lien, sans publicité, sans traceur et sans compte.*

## What it does

- Works with 21 platforms. YouTube is on hold for now.
- Video, audio only or muted video, with a choice of quality and audio format.
- Several media in one post: pick the ones you want.
- **Repair**: fixes a video that does not open, shows no duration or refuses to
  skip ahead. It runs in your browser; the file is never uploaded.
- Local processing: video and sound can be assembled on your device with FFmpeg
  compiled to WebAssembly.
- Installable app, share target on Android, keyboard shortcuts, light and dark
  themes, reduced motion.

## How it works

```
Browser (Next.js)
   |  POST /api/media  (same origin, rate limited per IP)
   v
Next.js server route  --->  processing API (cobalt, pinned and unmodified)
                                   |
                                   +--- streams the file back
```

The site never stores the media. The shared API key stays on the server and
never reaches the browser.

## Run it

You need Node.js 22 or later, pnpm, and a running
[cobalt](https://github.com/imputnet/cobalt) API instance.

```bash
pnpm install
node scripts/fetch-ffmpeg-lgpl.mjs   # downloads and verifies the FFmpeg core
NEXT_PUBLIC_API_URL=https://your-api.example.com pnpm dev
```

[`deploy/`](deploy) holds the Dockerfiles, the Compose files and an
[`.env.example`](deploy/.env.example) that describes every setting. The site
stays out of search engines until you set `SITE_INDEXABLE=1`.

## Check your changes

```bash
pnpm typecheck
pnpm lint
pnpm test    # unit tests (Vitest)
pnpm e2e     # browser tests (Playwright); the API is mocked, nothing is downloaded
```

## Fair use

Save only what you have the right to save: your own posts, free content, or
media whose author agrees. Mille Megas does not open private posts or paid
content.

## Licence and credits

- This site is our own code, published under [AGPL-3.0](LICENSE).
- Processing is done by [cobalt](https://github.com/imputnet/cobalt) (AGPL-3.0),
  used unmodified from a
  [pinned commit](https://github.com/zImPatrick/cobalt/tree/b560379b4991b8cd7ff7f17f324a19a7cc207239).
  Thank you to imput. This project is not affiliated with them, and uses neither
  their web front end nor their branding.
- The FFmpeg WebAssembly core is LGPL-2.1-or-later. Its licence texts, build
  configuration and checksums are served under `/ffmpeg/licenses/`.

If the tool helps you, a star on this repository helps others find it.
