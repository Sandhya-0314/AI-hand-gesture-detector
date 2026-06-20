const videoElement = document.querySelector(".input-video");
const canvasElement = document.querySelector(".output-canvas");
const canvasCtx = canvasElement.getContext("2d");
const cameraButton = document.getElementById("cameraButton");
const snapshotButton = document.getElementById("snapshotButton");
const voiceButton = document.getElementById("voiceButton");
const clearHistoryButton = document.getElementById("clearHistoryButton");
const gestureName = document.getElementById("gestureName");
const gestureHint = document.getElementById("gestureHint");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const handednessText = document.getElementById("handednessText");
const fpsText = document.getElementById("fpsText");
const historyList = document.getElementById("historyList");

let camera = null;
let running = false;
let hands = null;
let voiceEnabled = false;
let lastSpokenGesture = "";
let lastHistoryGesture = "";
let lastThemeGesture = "";
let frameCount = 0;
let lastFpsTime = performance.now();
const recentGestures = [];
const history = [];

const fingerTips = {
  thumb: 4,
  index: 8,
  middle: 12,
  ring: 16,
  pinky: 20,
};

const fingerPips = {
  thumb: 3,
  index: 6,
  middle: 10,
  ring: 14,
  pinky: 18,
};

function setStatus(message, ready = false) {
  statusText.textContent = message;
  statusDot.classList.toggle("ready", ready);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isFingerExtended(landmarks, finger, handedness) {
  const tip = landmarks[fingerTips[finger]];
  const pip = landmarks[fingerPips[finger]];

  if (finger === "thumb") {
    return handedness === "Right" ? tip.x < pip.x : tip.x > pip.x;
  }

  return tip.y < pip.y;
}

function isFingerFolded(landmarks, finger) {
  return landmarks[fingerTips[finger]].y > landmarks[fingerPips[finger]].y;
}

function isThumbsUpPose(landmarks) {
  const thumbTip = landmarks[4];
  const thumbIp = landmarks[3];
  const thumbMcp = landmarks[2];
  const wrist = landmarks[0];
  const palmSize = distance(wrist, landmarks[9]);
  const otherFingersFolded = ["index", "middle", "ring", "pinky"].every((finger) =>
    isFingerFolded(landmarks, finger),
  );
  const thumbPointsUp = thumbTip.y < thumbIp.y && thumbTip.y < thumbMcp.y - palmSize * 0.08;
  const thumbAbovePalm = thumbTip.y < wrist.y;

  return otherFingersFolded && thumbPointsUp && thumbAbovePalm;
}

function getVisibleHandLabel(handedness) {
  return handedness === "Right" ? "Left" : "Right";
}

function classifyGesture(landmarks, handedness) {
  const fingers = {
    thumb: isFingerExtended(landmarks, "thumb", handedness),
    index: isFingerExtended(landmarks, "index", handedness),
    middle: isFingerExtended(landmarks, "middle", handedness),
    ring: isFingerExtended(landmarks, "ring", handedness),
    pinky: isFingerExtended(landmarks, "pinky", handedness),
  };

  const extendedCount = Object.values(fingers).filter(Boolean).length;
  const thumbIndexDistance = distance(landmarks[4], landmarks[8]);
  const palmSize = distance(landmarks[0], landmarks[9]);
  const isOkCircle = thumbIndexDistance < palmSize * 0.42;

  if (isThumbsUpPose(landmarks)) {
    return ["Thumbs Up", "Thumb is pointing up and the other fingers are folded.", 90];
  }

  if (isOkCircle && fingers.middle && fingers.ring && fingers.pinky) {
    return ["OK Sign", "The AI sees an OK circle.", 92];
  }

  if (fingers.thumb && fingers.index && !fingers.middle && !fingers.ring && fingers.pinky) {
    return ["I Love You", "Thumb, index, and pinky are raised.", 88];
  }

  if (fingers.index && fingers.middle && !fingers.ring && !fingers.pinky && !fingers.thumb) {
    return ["Peace", "Cyber blue mode unlocked.", 90];
  }

  if (
    (fingers.thumb || landmarks[4].y < landmarks[3].y) &&
    !fingers.index &&
    !fingers.middle &&
    !fingers.ring &&
    !fingers.pinky
  ) {
    return ["Thumbs Up", "Confirmed with a thumbs up.", 86];
  }

  if (!fingers.thumb && fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) {
    return ["Pointing", "Index finger is directing the AI.", 84];
  }

  if (extendedCount >= 4) {
    return ["Open Palm", "Emerald scan mode restored.", 82];
  }

  if (extendedCount === 0) {
    return ["Fist", "Focus red mode activated.", 80];
  }

  return ["Unknown", "Try one of the gestures from the list.", 35];
}

function getStableGesture(name) {
  recentGestures.push(name);
  if (recentGestures.length > 8) {
    recentGestures.shift();
  }

  const counts = recentGestures.reduce((all, current) => {
    all[current] = (all[current] || 0) + 1;
    return all;
  }, {});

  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

function updateFps() {
  frameCount += 1;
  const now = performance.now();
  if (now - lastFpsTime >= 1000) {
    fpsText.textContent = String(frameCount);
    frameCount = 0;
    lastFpsTime = now;
  }
}

function speakGesture(name) {
  if (!voiceEnabled || name === "Unknown" || name === "No Hand" || name === lastSpokenGesture) {
    return;
  }

  lastSpokenGesture = name;
  window.speechSynthesis.cancel();
  const message = new SpeechSynthesisUtterance(`${name} detected`);
  message.rate = 1;
  message.pitch = 1.05;
  window.speechSynthesis.speak(message);
}

function addHistory(name) {
  if (name === "Unknown" || name === "No Hand" || name === lastHistoryGesture) {
    return;
  }

  lastHistoryGesture = name;
  history.unshift({
    name,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
  });

  history.splice(6);
  renderHistory();
}

function renderHistory() {
  if (!history.length) {
    historyList.innerHTML = "<li>No signs detected yet.</li>";
    return;
  }

  historyList.innerHTML = history
    .map(
      (item) =>
        `<li><b>${item.name}</b><span>Detected at ${item.time}</span></li>`,
    )
    .join("");
}

function applyGestureTheme(name) {
  if (name === lastThemeGesture) {
    return;
  }

  if (name === "Peace") {
    document.body.dataset.theme = "blue";
    lastThemeGesture = name;
  } else if (name === "Fist") {
    document.body.dataset.theme = "red";
    lastThemeGesture = name;
  } else if (name === "Open Palm") {
    document.body.dataset.theme = "green";
    lastThemeGesture = name;
  }
}

function takeSnapshot() {
  if (!canvasElement.width || !canvasElement.height) {
    return;
  }

  const link = document.createElement("a");
  link.download = `gesture-snapshot-${Date.now()}.png`;
  link.href = canvasElement.toDataURL("image/png");
  link.click();
}

function fitCanvasToDisplay() {
  const width = canvasElement.clientWidth;
  const height = canvasElement.clientHeight;
  if (canvasElement.width !== width || canvasElement.height !== height) {
    canvasElement.width = width;
    canvasElement.height = height;
  }
}

function onResults(results) {
  fitCanvasToDisplay();
  updateFps();
  const theme = getComputedStyle(document.body);
  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

  if (results.multiHandLandmarks?.length) {
    const landmarks = results.multiHandLandmarks[0];
    const rawHandedness = results.multiHandedness?.[0]?.label ?? "Right";
    const visibleHandedness = getVisibleHandLabel(rawHandedness);
    const [rawName, hint] = classifyGesture(landmarks, visibleHandedness);
    const name = getStableGesture(rawName);

    drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
      color: theme.getPropertyValue("--accent").trim(),
      lineWidth: 4,
    });
    drawLandmarks(canvasCtx, landmarks, {
      color: theme.getPropertyValue("--accent-2").trim(),
      lineWidth: 2,
      radius: 4,
    });

    gestureName.textContent = name;
    gestureHint.textContent = hint;
    handednessText.textContent = visibleHandedness;
    addHistory(name);
    applyGestureTheme(name);
    speakGesture(name);
  } else {
    gestureName.textContent = "No Hand";
    gestureHint.textContent = "Place one hand inside the camera view.";
    handednessText.textContent = "None";
  }

  canvasCtx.restore();
}

function createHandsModel() {
  const model = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
  });

  model.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.72,
    minTrackingConfidence: 0.68,
  });

  model.onResults(onResults);
  return model;
}

async function startCamera() {
  if (running) {
    camera.stop();
    running = false;
    cameraButton.textContent = "Start Camera";
    gestureName.textContent = "Paused";
    gestureHint.textContent = "Press Start Camera to resume detection.";
    return;
  }

  cameraButton.disabled = true;
  cameraButton.textContent = "Starting...";

  try {
    if (!hands) {
      hands = createHandsModel();
    }

    camera = new Camera(videoElement, {
      onFrame: async () => {
        await hands.send({ image: videoElement });
      },
      width: 1280,
      height: 720,
    });

    await camera.start();
    running = true;
    setStatus("Camera running", true);
    cameraButton.textContent = "Pause Camera";
  } catch (error) {
    console.error(error);
    setStatus("Camera blocked", false);
    gestureName.textContent = "Camera Error";
    gestureHint.textContent = "Allow webcam permission in Chrome or Edge, then refresh.";
    cameraButton.textContent = "Start Camera";
  } finally {
    cameraButton.disabled = false;
  }
}

window.addEventListener("resize", fitCanvasToDisplay);
cameraButton.addEventListener("click", startCamera);
snapshotButton.addEventListener("click", takeSnapshot);
voiceButton.addEventListener("click", () => {
  voiceEnabled = !voiceEnabled;
  voiceButton.textContent = voiceEnabled ? "Voice On" : "Voice Off";
  if (!voiceEnabled) {
    window.speechSynthesis.cancel();
  }
});
clearHistoryButton.addEventListener("click", () => {
  history.length = 0;
  lastHistoryGesture = "";
  renderHistory();
});

setStatus("Model ready", true);
