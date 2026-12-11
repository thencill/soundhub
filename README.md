# SoundHub

A browser-based soundboard. No account or server-side database required.

## Features
- Nine built-in synthesized sound effects.
- Upload MP3, WAV, and OGG audio files.
- Custom sound names and button colors.
- Search, master volume, simultaneous playback, and Stop All.
- Keyboard shortcuts: **1–9** play the starter sounds; **Space** stops playback.
- Uploaded audio is stored locally in the browser using IndexedDB.

## Deploy on Cloudflare Pages
This is a static site. Use:
- Framework preset: **None**
- Build command: leave blank
- Build output directory: **/** (repository root; enter `.` if the dashboard expects a relative path)

The site uses plain HTML, CSS, and JavaScript. No build step is required.

## Local development
Open `index.html` in a modern browser, or serve this folder with any static HTTP server.

## Storage note
Uploaded files remain in the current browser profile on the current device. Clearing site data or using another browser/device will not carry those uploads over. Cloud sync and accounts are not included in this first version.
