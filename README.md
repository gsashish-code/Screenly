# Screenly

A browser extension for recording your tab or screen with an optional webcam
bubble overlay (shape, position, and filter selectable), built with WXT + React.

![Pick your tab or your whole screen](screenshots/popup.png)

![Camera bubble, shape & filters](screenshots/recorder-setup.png)

![Trim & download in the browser](screenshots/editor.png)

## Features

- **Record your tab or your whole screen/window**, with optional microphone and
  tab/system speaker audio.
- **Webcam bubble overlay** — circle, square, or rounded — with adjustable
  size, corner position, and color filters (vivid, warm, cool, soft, grayscale,
  sepia), composited live onto the recording via canvas.
- **Built-in editor** to preview, trim, download (`.webm`), and delete
  recordings after capture.
- **Everything stays on your device.** Recordings are captured with the
  browser's native `tabCapture`/`getDisplayMedia`/`getUserMedia` APIs and saved
  to local IndexedDB — nothing is uploaded anywhere. See [PRIVACY.md](PRIVACY.md).

## Development

This project uses [WXT](https://wxt.dev) with React.

```bash
npm install
npm run dev            # Chrome
npm run dev:firefox    # Firefox
```

Other useful scripts:

```bash
npm run build           # production build (Chrome)
npm run build:firefox   # production build (Firefox)
npm run zip              # package for distribution (Chrome)
npm run zip:firefox      # package for distribution (Firefox)
npm run compile          # type-check without emitting
```

## Permissions

Screenly requests `tabCapture`, `storage`, `activeTab`, and `tabs` — used
solely to capture the active tab, remember your recording preferences, and
manage the recorder/editor tabs it opens. See [PRIVACY.md](PRIVACY.md) for
details.
