# Cogniterm

Linux desktop app for Cogniterm. You type a request in a terminal-style console. The app sends it to the [Cogniterm Agents](https://github.com/Dinith132/Cogniterm_Agents) backend, shows the plan and each generated command, runs approved commands on this machine, and streams the result back.

## What you get

- A console for requests, plans, command blocks, and step output.
- A progress drawer that tracks each step.
- Approval mode, where each command waits for you, or auto-run, where commands execute as they arrive.
- Settings for API keys, failover order, and a live key test. Keys are stored by the Python backend.
- Light and dark themes, plus a display-size control saved on this machine.
- `sudo` commands are rewritten to `pkexec` so Polkit can prompt for permission.

The app talks to the backend at `http://localhost:8000` and `ws://localhost:8000/ws`. Override the base URL by loading the window with a `backend` query parameter.

## Requirements

- Node.js and npm
- The Cogniterm Agents server running on port 8000
- At least one working API key, added from Settings

## Run in development

```bash
npm install
npm run dev
```

`npm run dev` compiles TypeScript, copies the HTML and CSS into `dist/`, and reloads Electron when the compiler output changes.

To launch the last build without the watcher:

```bash
npm start
```

## Build a Linux AppImage

```bash
npm run build
```

The AppImage is written to `dist_build/`. The app id is `com.dinith.cogniterm`.

## Using it

1. Start the Agents server and open this app. The sidebar shows whether the WebSocket is connected.
2. Open Settings and add a provider key. Drag a row to change which key is tried first. Use **Test** before relying on a new key.
3. Turn **Auto-run commands** off if you want to approve every command. Leave it on only when you trust the generated commands.
4. Return to Console and send a request, for example `scan local network for active hosts`.
5. Watch the progress drawer. Reject a command to stop the rest of the run, since later steps depend on earlier output.

## Layout

```
src/main.ts        Electron main process, shell execution, pkexec
src/preload.ts     Bridge exposed to the window
src/renderer.ts    Console, settings, WebSocket client
src/index.html     Console and Settings screens
assets/style.css   Theme and layout
```

`dist/` and `dist_build/` are build output and are not part of the source.
