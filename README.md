# AI Hand Gesture Detector

A ready-to-run browser project that detects hand signs using an AI hand-landmark model and a webcam.

## Features

- Real-time webcam hand tracking
- AI-powered 21-point hand landmark detection with MediaPipe Hands
- Live AI confidence meter
- Detection history with timestamps
- Voice announcement toggle
- Snapshot download button
- Gesture-powered themes:
  - Peace switches to cyber blue mode
  - Fist switches to focus red mode
  - Open Palm switches back to emerald mode
- Gesture recognition for:
  - Thumbs Up
  - Peace
  - Open Palm
  - Fist
  - Pointing
  - OK Sign
  - I Love You
- Responsive UI for desktop and mobile
- No package installation required

## Run The Project

Open a terminal in this folder and run one of these commands.

If `npm` works on your computer:

```bash
npm start
```

If `npm` is not recognized, use the bundled Node runtime:

```powershell
& "C:\Users\LENOVO\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" server.js
```

The server automatically opens the app in your browser. If port `3000` is busy, it tries `3001`, then `3002`, and prints the final URL in the terminal.

You can also open the printed URL manually, for example:

```text
http://localhost:3000
```

Allow camera permission when the browser asks.

## Run From VS Code

1. Open VS Code.
2. Choose `File > Open Folder`.
3. Select this folder: `ai-hand-gesture-detector`.
4. Press `F5` and choose `Run AI Hand Gesture Detector`.
5. The app opens in your browser.

You can also run it from `Terminal > Run Task > Start AI Hand Gesture Detector`.

## Important

The page needs internet access because the MediaPipe AI model is loaded from a CDN. Webcam access works best from `localhost` or HTTPS.

## Project Structure

```text
ai-hand-gesture-detector/
  index.html
  styles.css
  app.js
  server.js
  package.json
  .vscode/
    launch.json
    tasks.json
  README.md
```

## How To Improve It

- Add more gestures inside `classifyGesture()` in `app.js`.
- Save detected gestures to a database.
- Add voice output for recognized signs.
- Train a custom classifier for more sign-language words.
