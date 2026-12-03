import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { getGroundHeight, resolveCollisions } from "./noise.js";
import { createCharacter } from "./character.js";
import { buildAlmatyWorld } from "./world.js";
import { createGameAudio } from "./audio.js";

// ---------------------------------------------------------------------------
// Renderer & Post-Processing
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.15, 1600);

const composer = new EffectComposer(
  renderer,
  new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: 4,
  })
);
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.26,
  0.45,
  0.86
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
});

// ---------------------------------------------------------------------------
// Build World, Character, Audio
// ---------------------------------------------------------------------------
const world = buildAlmatyWorld(scene);
const character = createCharacter();
scene.add(character.root);
const audio = createGameAudio();

// ---------------------------------------------------------------------------
// Player Physics & GTA State
// ---------------------------------------------------------------------------
const player = {
  pos: new THREE.Vector3(-10, 0, -11.5),
  vel: new THREE.Vector3(0, 0, 0),
  yaw: Math.PI, // Facing South toward 15x4 Parking, Hotel Kazakhstan & Kok-Tobe
  grounded: true,
  posture: "stand", // stand | sit_bench | sit_ground | lie
  state: "idle", // idle | walk | sprint | jump | sit_bench | sit_ground | lie
  walkPhase: 0,
  lastStepHalf: 0,
  waveTimer: 0,
  activeSeat: null,
  applesCollected: 0,
  discovered: new Set(),
};

// Camera Modes: 0 = 3rd-person close (GTA standard), 1 = 3rd-person wide, 2 = 1st-person
// camYaw = 0 looks South (-Z) from +Z behind player; player.yaw = Math.PI faces South (-Z).
const camState = {
  yaw: 0,
  pitch: 0.1,
  dist: 5.8,
  mode: 0,
  dragging: false,
  lastX: 0,
  lastY: 0,
  currentPos: new THREE.Vector3(-10, 2.2, -5.7),
  currentTarget: new THREE.Vector3(-10, 1.65, -11.5),
};

const TIME_MODES = ["Golden Sunset", "Blue-Hour Neon", "Alpine Morning"];
let timeMode = 0;

// ---------------------------------------------------------------------------
// HUD References
// ---------------------------------------------------------------------------
const hudDistrict = document.getElementById("hud-district");
const hudTime = document.getElementById("hud-time");
const hudApples = document.getElementById("hud-apples");
const hudPrompt = document.getElementById("hud-prompt");
const hudToast = document.getElementById("hud-toast");
const hudControls = document.getElementById("hud-controls");
const welcomeBanner = document.getElementById("welcome-banner");
const mapModal = document.getElementById("map-modal");
const radarCanvas = document.getElementById("radar");
const radarCtx = radarCanvas.getContext("2d");

let toastTimer = 0;
function showToast(title, sub = "") {
  hudToast.innerHTML = `<div class="toast-title">${title}</div>${sub ? `<div class="toast-sub">${sub}</div>` : ""}`;
  hudToast.classList.add("visible");
  toastTimer = 3.2;
}

// Fast-Travel / Teleport helper (faceYaw: character facing angle; camera sits behind at faceYaw + PI)
function warpTo(x, z, faceYaw, name) {
  player.posture = "stand";
  player.state = "idle";
  player.activeSeat = null;
  player.vel.set(0, 0, 0);
  const gy = getGroundHeight(x, z);
  player.pos.set(x, gy, z);
  player.yaw = faceYaw;
  camState.yaw = faceYaw + Math.PI;
  camState.pitch = 0.08;

  const d = camState.mode === 1 ? camState.dist * 1.55 : camState.dist;
  const pivot = new THREE.Vector3(x, gy + 1.65, z);
  camState.currentTarget.copy(pivot);
  camState.currentPos.set(
    pivot.x + Math.sin(camState.yaw) * Math.cos(camState.pitch) * d,
    Math.max(getGroundHeight(pivot.x, pivot.z) + 0.65, pivot.y + Math.sin(camState.pitch) * d),
    pivot.z + Math.cos(camState.yaw) * Math.cos(camState.pitch) * d
  );

  mapModal.classList.remove("open");
  showToast(name, "Arrived");
}

window.__ALMATY_WARP__ = warpTo;

// ---------------------------------------------------------------------------
// Input Handling (WASD, Arrows, Space, Shift, E, C, F, T, V, M, H, N, Mouse)
// ---------------------------------------------------------------------------
const keys = new Set();

function dismissWelcome() {
  if (welcomeBanner && !welcomeBanner.classList.contains("hidden")) {
    welcomeBanner.classList.add("hidden");
  }
}

window.addEventListener("keydown", (e) => {
  audio.ensureStarted();
  dismissWelcome();
  const code = e.code;

  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
    e.preventDefault();
  }

  if (!keys.has(code)) {
    if (code === "Space") handleJump();
    else if (code === "KeyE") handleSitAction();
    else if (code === "KeyC") handleGroundSit();
    else if (code === "KeyZ") handleLieMode();
    else if (code === "KeyF") {
      player.waveTimer = 1.6;
    } else if (code === "KeyT") {
      timeMode = (timeMode + 1) % TIME_MODES.length;
      world.applyTimeOfDay(timeMode);
      hudTime.textContent = TIME_MODES[timeMode];
      showToast(TIME_MODES[timeMode], "Time of Day");
    } else if (code === "KeyV") {
      camState.mode = (camState.mode + 1) % 3;
      const labels = ["Third-Person Close", "Third-Person Wide", "First-Person Explorer"];
      showToast(labels[camState.mode], "Camera Mode");
    } else if (code === "KeyM") {
      mapModal.classList.toggle("open");
      if (mapModal.classList.contains("open") && document.pointerLockElement) {
        document.exitPointerLock();
      }
    } else if (code === "KeyH") {
      hudControls.classList.toggle("collapsed");
    } else if (code === "KeyN") {
      const m = audio.toggleMute();
      showToast(m ? "Audio Muted" : "Audio Unmuted");
    } else if (code === "Digit1") warpTo(-72, -29, Math.PI, "Republic Square");
    else if (code === "Digit2") warpTo(22, -23, 2.75, "Hotel Kazakhstan");
    else if (code === "Digit3") warpTo(-48, 36, Math.PI / 2, "Arbat Walk");
    else if (code === "Digit4") warpTo(48, 22, 0, "Zenkov Cathedral");
    else if (code === "Digit5") warpTo(88, -68, -1.75, "Kok-Tobe Summit");
    else if (code === "Digit6") warpTo(-10, -24, Math.PI, "City 15x4 Parking");
  }
  keys.add(code);
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

// Mouse Look: supports Pointer Lock on canvas click AND click-and-drag fallback
renderer.domElement.addEventListener("mousedown", (e) => {
  audio.ensureStarted();
  dismissWelcome();
  if (mapModal.classList.contains("open")) return;
  camState.dragging = true;
  camState.lastX = e.clientX;
  camState.lastY = e.clientY;
  if (document.pointerLockElement !== renderer.domElement && e.button === 0) {
    renderer.domElement.requestPointerLock?.();
  }
});

window.addEventListener("mouseup", () => {
  camState.dragging = false;
});

window.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement === renderer.domElement) {
    camState.yaw -= e.movementX * 0.0026;
    camState.pitch = THREE.MathUtils.clamp(camState.pitch + e.movementY * 0.0022, -0.35, 1.15);
  } else if (camState.dragging) {
    const dx = e.clientX - camState.lastX;
    const dy = e.clientY - camState.lastY;
    camState.lastX = e.clientX;
    camState.lastY = e.clientY;
    camState.yaw -= dx * 0.0045;
    camState.pitch = THREE.MathUtils.clamp(camState.pitch + dy * 0.004, -0.35, 1.15);
  }
});

renderer.domElement.addEventListener(
  "wheel",
  (e) => {
    camState.dist = THREE.MathUtils.clamp(camState.dist + e.deltaY * 0.005, 3.0, 15.0);
  },
  { passive: true }
);

// Fast travel button clicks inside map modal
document.querySelectorAll("[data-warp]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const [x, z, yaw, name] = btn.dataset.warp.split(",");
    warpTo(Number(x), Number(z), Number(yaw), name);
  });
});

// ---------------------------------------------------------------------------
// Actions: Jump, Sit on Bench, Sit on Ground
// ---------------------------------------------------------------------------
function findNearestSeat(maxDist = 2.6) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.seats) {
    const d = Math.hypot(player.pos.x - s.pos.x, player.pos.z - s.pos.z);
    if (d < bestD && Math.abs(player.pos.y - s.pos.y) < 1.8) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function detachSeatToGround() {
  if (player.activeSeat) {
    const fwd = new THREE.Vector3(0, 0, 0.85).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.activeSeat.yaw);
    player.pos.x = player.activeSeat.pos.x + fwd.x;
    player.pos.z = player.activeSeat.pos.z + fwd.z;
    player.pos.y = getGroundHeight(player.pos.x, player.pos.z);
    player.activeSeat = null;
  }
}

function handleJump() {
  if (player.posture === "sit_bench") {
    detachSeatToGround();
    player.posture = "sit_ground";
  }
  if (player.grounded) {
    player.vel.y = 8.4;
    player.grounded = false;
    player.state = "jump";
    audio.playJump();
  }
}

function standUp() {
  detachSeatToGround();
  player.posture = "stand";
  player.state = "idle";
}

function handleSitAction() {
  if (player.posture === "sit_bench" || player.posture === "sit_ground") {
    standUp();
    audio.playSit();
    return;
  }
  const seat = findNearestSeat();
  if (seat) {
    player.activeSeat = seat;
    player.pos.copy(seat.pos);
    player.yaw = seat.yaw;
    player.vel.set(0, 0, 0);
    player.grounded = true;
    player.posture = "sit_bench";
    player.state = "sit_bench";
    audio.playSit();
  } else {
    handleGroundSit();
  }
}

function handleGroundSit() {
  if (player.posture === "sit_ground" || player.posture === "sit_bench") {
    standUp();
    audio.playSit();
    return;
  }
  detachSeatToGround();
  if (player.grounded) {
    player.vel.set(0, 0, 0);
    player.posture = "sit_ground";
    player.state = "sit_ground";
    audio.playSit();
  }
}

function handleLieMode() {
  if (player.posture === "lie") {
    standUp();
    audio.playSit();
    return;
  }
  detachSeatToGround();
  if (player.grounded) {
    player.vel.set(0, 0, 0);
    player.posture = "lie";
    player.state = "lie";
    audio.playSit();
    showToast("Lie Mode", "Press Z to stand up");
  }
}

// ---------------------------------------------------------------------------
// Radar Minimap Renderer
// ---------------------------------------------------------------------------
function drawRadar() {
  const size = radarCanvas.width;
  const half = size / 2;
  const scale = 0.72; // pixels per meter
  radarCtx.clearRect(0, 0, size, size);

  radarCtx.save();
  radarCtx.beginPath();
  radarCtx.arc(half, half, half - 2, 0, Math.PI * 2);
  radarCtx.clip();

  // Dark radar background
  radarCtx.fillStyle = "rgba(12, 18, 28, 0.88)";
  radarCtx.fillRect(0, 0, size, size);

  // Rotate world around player heading / camera yaw so "Up" on radar is camera forward!
  radarCtx.translate(half, half);
  radarCtx.rotate(camState.yaw - Math.PI);

  const toRadar = (wx, wz) => [
    (wx - player.pos.x) * scale,
    (wz - player.pos.z) * scale,
  ];

  // Panfilov Park green square
  const [px, pz] = toRadar(14, 14);
  radarCtx.fillStyle = "rgba(44, 92, 52, 0.55)";
  radarCtx.fillRect(px, pz, 76 * scale, 74 * scale);

  // Kok-Tobe green circle
  const [kx, kz] = toRadar(86, -78);
  radarCtx.fillStyle = "rgba(62, 108, 60, 0.5)";
  radarCtx.beginPath();
  radarCtx.arc(kx, kz, 45 * scale, 0, Math.PI * 2);
  radarCtx.fill();

  // Republic Square plaza (West of 15x4 parking)
  const [rx, rz] = toRadar(-98, -66);
  radarCtx.fillStyle = "rgba(135, 128, 118, 0.45)";
  radarCtx.fillRect(rx, rz, 52 * scale, 40 * scale);

  // 15x4 Parking Complex (Left of Hotel Kazakhstan)
  const [pkx, pkz] = toRadar(-39, -68);
  radarCtx.fillStyle = "rgba(52, 62, 78, 0.85)";
  radarCtx.fillRect(pkx, pkz, 58 * scale, 43 * scale);
  radarCtx.strokeStyle = "rgba(220, 210, 180, 0.35)";
  radarCtx.lineWidth = 1;
  radarCtx.strokeRect(pkx, pkz, 58 * scale, 43 * scale);

  // Dostyk (north of Abay) & Abay Avenues
  radarCtx.fillStyle = "rgba(70, 82, 104, 0.75)";
  const [dx0, dz0] = toRadar(-5, -20);
  radarCtx.fillRect(dx0, dz0, 10 * scale, 130 * scale);
  const [ax0, az0] = toRadar(-115, -25);
  radarCtx.fillRect(ax0, az0, 230 * scale, 10 * scale);

  // Landmarks (cyan diamonds)
  radarCtx.fillStyle = "#6ec8ff";
  for (const lm of world.landmarks) {
    const [lx, lz] = toRadar(lm.x, lm.z);
    radarCtx.fillRect(lx - 3, lz - 3, 6, 6);
  }

  // Uncollected Golden Apples
  radarCtx.fillStyle = "#ffc845";
  for (const a of world.apples) {
    if (a.collected) continue;
    const [apx, apz] = toRadar(a.x, a.z);
    radarCtx.beginPath();
    radarCtx.arc(apx, apz, 3.2, 0, Math.PI * 2);
    radarCtx.fill();
  }

  radarCtx.restore();

  // Player center arrow
  radarCtx.save();
  radarCtx.translate(half, half);
  radarCtx.rotate(camState.yaw - player.yaw);
  radarCtx.fillStyle = "#ffffff";
  radarCtx.beginPath();
  radarCtx.moveTo(0, -6);
  radarCtx.lineTo(4.5, 5);
  radarCtx.lineTo(0, 2.5);
  radarCtx.lineTo(-4.5, 5);
  radarCtx.closePath();
  radarCtx.fill();
  radarCtx.restore();
}

// ---------------------------------------------------------------------------
// Main Game Loop
// ---------------------------------------------------------------------------
const timer = new THREE.Timer();
timer.connect(document);

function animate() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  const elapsed = timer.getElapsed();

  // 1. Movement Input relative to camera yaw
  let moveX = 0;
  let moveZ = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) moveZ -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) moveZ += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) moveX -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) moveX += 1;

  const hasMoveInput = moveX !== 0 || moveZ !== 0;
  const sprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");

  // Moving while seated on a bench steps smoothly off onto the ground while staying seated
  if (hasMoveInput && player.posture === "sit_bench") {
    detachSeatToGround();
    player.posture = "sit_ground";
  }

  // Keyboard camera yaw assist (Q / R or [ / ]) for trackpad convenience
  if (keys.has("KeyQ")) camState.yaw += 1.8 * dt;
  if (keys.has("KeyR")) camState.yaw -= 1.8 * dt;

  let speedNorm = 0;
  if (player.posture !== "sit_bench") {
    const baseWalk = player.posture === "lie" ? 2.2 : player.posture === "sit_ground" ? 3.4 : 4.8;
    const baseSprint = player.posture === "lie" ? 4.2 : player.posture === "sit_ground" ? 6.2 : 9.6;
    const maxSpeed = sprinting ? baseSprint : baseWalk;

    if (hasMoveInput) {
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;

      const sinY = Math.sin(camState.yaw);
      const cosY = Math.cos(camState.yaw);
      const worldDirX = -sinY * -moveZ + cosY * moveX;
      const worldDirZ = -cosY * -moveZ - sinY * moveX;

      player.vel.x = THREE.MathUtils.lerp(player.vel.x, worldDirX * maxSpeed, 1 - Math.exp(-12 * dt));
      player.vel.z = THREE.MathUtils.lerp(player.vel.z, worldDirZ * maxSpeed, 1 - Math.exp(-12 * dt));

      const targetYaw = Math.atan2(worldDirX, worldDirZ);
      let diff = targetYaw - player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.yaw += diff * (1 - Math.exp(-12 * dt));
    } else {
      player.vel.x = THREE.MathUtils.lerp(player.vel.x, 0, 1 - Math.exp(-12 * dt));
      player.vel.z = THREE.MathUtils.lerp(player.vel.z, 0, 1 - Math.exp(-12 * dt));
    }

    // Apply horizontal velocity & collisions
    player.pos.x += player.vel.x * dt;
    player.pos.z += player.vel.z * dt;
    resolveCollisions(player.pos, 0.44);

    // Gravity & Ground clamping
    const groundY = getGroundHeight(player.pos.x, player.pos.z);
    if (!player.grounded || player.pos.y > groundY + 0.02) {
      player.vel.y -= 21.5 * dt;
      player.pos.y += player.vel.y * dt;
      if (player.pos.y <= groundY) {
        player.pos.y = groundY;
        if (player.vel.y < -3.5) audio.playLand();
        player.vel.y = 0;
        player.grounded = true;
      }
    } else {
      player.pos.y = groundY;
      player.vel.y = 0;
      player.grounded = true;
    }

    const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
    speedNorm = THREE.MathUtils.clamp(horizSpeed / baseSprint, 0, 1);

    if (!player.grounded) {
      player.state = "jump";
    } else if (player.posture === "sit_ground") {
      player.state = "sit_ground";
    } else if (player.posture === "lie") {
      player.state = "lie";
    } else if (horizSpeed > 5.8) {
      player.state = "sprint";
    } else if (horizSpeed > 0.35) {
      player.state = "walk";
    } else {
      player.state = "idle";
    }

    if (player.grounded && horizSpeed > 0.3) {
      player.walkPhase += horizSpeed * 1.45 * dt;
      const half = Math.floor(player.walkPhase / Math.PI);
      if (half !== player.lastStepHalf) {
        player.lastStepHalf = half;
        if (player.posture === "stand") audio.playFootstep(sprinting);
      }
    }
  } else {
    player.state = "sit_bench";
  }

  if (player.waveTimer > 0) player.waveTimer = Math.max(0, player.waveTimer - dt);

  // Sync 3D Character transform & animation
  character.root.position.copy(player.pos);
  character.root.rotation.y = player.yaw;
  character.root.visible = camState.mode !== 2;
  character.updateAnimation(
    player.state,
    elapsed,
    dt,
    player.walkPhase,
    speedNorm,
    player.vel.y,
    player.waveTimer
  );

  // 2. Camera Follow / Orbit / First-Person
  const targetFov = camState.mode === 2 ? 68 : sprinting && hasMoveInput ? 55 : 49;
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-8 * dt));
  camera.updateProjectionMatrix();

  if (camState.mode === 2) {
    const eyeH =
      player.state === "lie"
        ? 0.32
        : player.state === "sit_bench"
          ? 1.25
          : player.state === "sit_ground"
            ? 0.92
            : 1.66;
    const headPos = new THREE.Vector3(player.pos.x, player.pos.y + eyeH, player.pos.z);
    const lookDir = new THREE.Vector3(
      -Math.sin(camState.yaw) * Math.cos(camState.pitch),
      -Math.sin(camState.pitch),
      -Math.cos(camState.yaw) * Math.cos(camState.pitch)
    );
    camera.position.copy(headPos);
    camera.lookAt(headPos.clone().add(lookDir.multiplyScalar(10)));
  } else {
    const baseDist = camState.mode === 1 ? camState.dist * 1.55 : camState.dist;
    const pivotOffsetY = player.state === "lie" ? 0.58 : player.state === "sit_ground" ? 1.05 : 1.65;
    const headPivot = new THREE.Vector3(
      player.pos.x,
      player.pos.y + pivotOffsetY,
      player.pos.z
    );
    const desiredPos = new THREE.Vector3(
      headPivot.x + Math.sin(camState.yaw) * Math.cos(camState.pitch) * baseDist,
      headPivot.y + Math.sin(camState.pitch) * baseDist,
      headPivot.z + Math.cos(camState.yaw) * Math.cos(camState.pitch) * baseDist
    );
    const minCamY = getGroundHeight(desiredPos.x, desiredPos.z) + 0.65;
    if (desiredPos.y < minCamY) desiredPos.y = minCamY;

    const k = 1 - Math.exp(-14 * dt);
    camState.currentPos.lerp(desiredPos, k);
    camState.currentTarget.lerp(headPivot, k);
    camera.position.copy(camState.currentPos);
    camera.lookAt(camState.currentTarget);
  }

  // 3. World Updates, Landmark Discovery & Golden Apples
  world.update(elapsed);

  // District detection
  let activeDistrict = "Almaty Streets";
  for (const lm of world.landmarks) {
    if (Math.hypot(player.pos.x - lm.x, player.pos.z - lm.z) < lm.radius) {
      activeDistrict = lm.name;
      if (!player.discovered.has(lm.id)) {
        player.discovered.add(lm.id);
        showToast(lm.name, "Landmark Discovered");
      }
      break;
    }
  }
  hudDistrict.textContent = activeDistrict;

  // Apple pickup check
  for (const a of world.apples) {
    if (!a.collected && player.pos.distanceTo(new THREE.Vector3(a.x, a.y, a.z)) < 2.1) {
      a.collected = true;
      a.mesh.visible = false;
      player.applesCollected++;
      hudApples.textContent = `${player.applesCollected} / ${world.apples.length}`;
      audio.playApple();
      showToast(a.name, `Golden Apples: ${player.applesCollected} / ${world.apples.length}`);
    }
  }

  // Context interaction prompt ([E] Sit / [Z] Lie / Stand)
  if (player.posture === "sit_bench") {
    hudPrompt.textContent = "[E] Stand Up · WASD to Scoot · [Z] Lie";
    hudPrompt.classList.add("visible");
  } else if (player.posture === "sit_ground") {
    hudPrompt.textContent = "[E] or [C] Stand Up · WASD to Move Seated · [Z] Lie";
    hudPrompt.classList.add("visible");
  } else if (player.posture === "lie") {
    hudPrompt.textContent = "[Z] Stand Up · WASD to Crawl · [C] Sit";
    hudPrompt.classList.add("visible");
  } else {
    const nearSeat = findNearestSeat();
    if (nearSeat) {
      hudPrompt.textContent = `[E] Sit on ${nearSeat.label}`;
      hudPrompt.classList.add("visible");
    } else {
      hudPrompt.classList.remove("visible");
    }
  }

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) hudToast.classList.remove("visible");
  }

  drawRadar();
  composer.render();
}

renderer.setAnimationLoop(animate);

// Expose lightweight state hook for automated QA
window.__GAME_STATE__ = () => ({
  pos: { x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2) },
  posture: player.posture,
  state: player.state,
  district: hudDistrict.textContent,
  apples: player.applesCollected,
  timeMode: TIME_MODES[timeMode],
  camMode: camState.mode,
});
