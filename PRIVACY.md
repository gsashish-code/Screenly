# Privacy Policy

**Last updated: 2026-07-28**

Screenly is a screen and webcam recorder that runs entirely inside your
browser. This document explains what data the extension accesses and, more
importantly, what it does not do with it.

## Summary

Screenly does not collect, transmit, sell, or share any of your data. It has
no backend server, no analytics, and no third-party integrations. Everything
happens locally on your device.

## What Screenly accesses, and why

| Data | Purpose |
| --- | --- |
| Tab or screen video/audio (via `tabCapture` / `getDisplayMedia`) | To record the content you choose to capture. |
| Webcam video (via `getUserMedia`) | To render the optional camera bubble overlay, only when you enable it. |
| Microphone audio (via `getUserMedia`) | To include your voice in the recording, only when you enable it. |
| Active tab / tabs info (`activeTab`, `tabs` permissions) | To identify which tab to capture and to open/manage the recorder and editor tabs. |
| Recording preferences (bubble shape, size, position, filter, mic/speaker/camera toggles) | Stored via `browser.storage.local` so your setup is remembered next time. |

None of this data leaves your device. There are no network requests made by
the extension — the codebase contains no calls to any external server or API.

## Where your recordings are stored

Finished recordings are saved as video blobs in your browser's local
IndexedDB (database `screenly-recordings`), scoped to the extension. They are
never uploaded, synced, or sent anywhere. You can:

- **Preview and trim** recordings in the built-in editor.
- **Download** a recording to your computer as a `.webm` file.
- **Delete** a recording, which permanently removes it from IndexedDB.

Recordings persist in local browser storage until you delete them or clear
your browser's site/extension data.

## Data sharing

Screenly does not share, sell, or transmit any data to third parties, ad
networks, or analytics services, because it does not communicate with any
external service at all.

## Changes to this policy

If Screenly's data practices ever change, this document will be updated
accordingly.

## Contact

Questions about this policy can be raised via the project's issue tracker.
