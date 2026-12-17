# Prompter

A mobile-friendly teleprompter with white text on black, adjustable scroll speed and text size, a three-second countdown, pause/resume, restart, and fullscreen where supported. Portrait and landscape layouts are supported. Touch or swipe the script to pause and reposition it.

Scripts and settings save automatically in this browser’s local storage. No database, API, account, or backend. Clearing browser data removes the script; different browsers and devices have separate scripts.

Text size ranges from 24px to 200px. Enable **One word per line** in setup or reading view to place each word on its own line while keeping the selected font size. Disable it to restore your original paragraph layout. Words wider than the screen can be scrolled horizontally. The mode saves with your other settings.

## Develop

```sh
npm install
npm run dev -- --hostname 0.0.0.0
```

Open http://localhost:3000 on your computer. On your phone, connect to the same Wi-Fi and open http://<your-computer-LAN-IP>:3000 (allow the development server through the firewall if needed).

## Build

```sh
npm run build
```

Deploy the generated out/ directory to a static web host. No Node server is needed in production. Use HTTPS for the optional screen wake lock; browser support for wake lock and fullscreen varies.

In reading view, Space pauses/resumes and Escape returns to editing. Switching to another tab pauses playback. The app requests that the screen stay awake while reading when supported.
