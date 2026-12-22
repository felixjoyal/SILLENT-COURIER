const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const menu = document.getElementById("menu");
const startButton = document.getElementById("start-button");
let audioContext;
let loopStarted = false;

function playTone(frequency = 440, duration = .08) {
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    gain.gain.setValueAtTime(.025, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (_) {
    // Audio is optional in browsers that block Web Audio.
  }
}

const warehouse = {
  corridors: [{ x: 0, y: 70, w: 960, h: 110 }, { x: 0, y: 250, w: 960, h: 110 }, { x: 80, y: 180, w: 110, h: 70 }, { x: 770, y: 180, w: 110, h: 70 }],
  doors: [{ x: 470, y: 70, w: 20, h: 110 }, { x: 470, y: 250, w: 20, h: 110 }],
  delivery: { x: 850, y: 95, w: 70, h: 55 }
};
const player = { x: 35, y: 95, w: 24, h: 34, baseHeight: 34, speed: 140, frame: 0, mode: "walk" };
let currentLevel = 1;
const switches = [
  { x: 430, y: 205, w: 18, h: 18, active: false, label: "Security", sequence: 1 },
  { x: 500, y: 205, w: 18, h: 18, active: false, label: "Vent", sequence: 2 },
  { x: 570, y: 205, w: 18, h: 18, active: false, label: "Safe zone", sequence: 3 }
];
let puzzleStep = 1;
const cameras = [{ x: 820, y: 120, angle: 2.3 }];
const finalGate = { x: 740, y: 250, w: 20, h: 110 };
const packageObject = { x: 210, y: 105, w: 22, h: 20, carried: false };
let packageStatus = "Package ready";
let noise = 0;
let alertStatus = "Sensors quiet";
let alarmFlash = 0;
let elapsed = 0;
let paused = false;
let score = 1000;
let energy = 100;
let interactions = 0;
const interactionLimit = 20;
const levelLimit = 180;
const sensors = [{ x: 390, y: 115, radius: 95, threshold: 15 }, { x: 690, y: 295, radius: 105, threshold: 15 }];
const creakTiles = [{ x: 300, y: 250, w: 55, h: 110 }, { x: 620, y: 70, w: 55, h: 110 }];
const guard = { x: 560, y: 250, w: 24, h: 34, direction: 1, range: [520, 760] };
const closingDoor = { x: 445, y: 250, w: 18, h: 110, phase: 0 };
const keys = {};

function rectsOverlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function inCorridor(rect) {
  return warehouse.corridors.some(r => rect.x >= r.x && rect.x + rect.w <= r.x + r.w &&
    rect.y >= r.y && rect.y + rect.h <= r.y + r.h);
}

function drawWarehouse() {
  ctx.fillStyle = "#111820"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#2d3b46"; warehouse.corridors.forEach(r => ctx.fillRect(r.x, r.y, r.w, r.h));
  ctx.fillStyle = "#8a6542"; warehouse.doors.forEach(r => ctx.fillRect(r.x, r.y, r.w, r.h));
  if (currentLevel === 2) {
    ctx.fillStyle = puzzleStep > switches.length ? "#35b87b" : "#a33b45";
    ctx.fillRect(finalGate.x, finalGate.y, finalGate.w, finalGate.h);
  }
  ctx.fillStyle = "#35b87b"; ctx.fillRect(warehouse.delivery.x, warehouse.delivery.y, warehouse.delivery.w, warehouse.delivery.h);
  ctx.fillStyle = "#dff"; ctx.font = "16px system-ui"; ctx.fillText("DELIVERY", warehouse.delivery.x + 5, warehouse.delivery.y + 32);
}

function drawPlayer() {
  ctx.fillStyle = "#67b7ff";
  ctx.fillRect(player.x, player.y, player.w, player.h);
  ctx.fillStyle = "#d7efff";
  ctx.fillRect(player.x + 5, player.y + 5, player.w - 10, 7);
  ctx.fillStyle = "#24445f";
  const leg = Math.floor(player.frame) % 2 ? 5 : 0;
  ctx.fillRect(player.x + 3, player.y + player.h - 5, 6, 5 + leg);
  ctx.fillRect(player.x + 15, player.y + player.h - 5, 6, 5 - leg);
}

function drawPackage() {
  if (packageObject.carried) {
    packageObject.x = player.x + player.w;
    packageObject.y = player.y + 8;
  }
  if (!packageObject.carried || packageObject.carried) {
    ctx.fillStyle = "#c58a45";
    ctx.fillRect(packageObject.x, packageObject.y, packageObject.w, packageObject.h);
    ctx.fillStyle = "#75451f";
    ctx.fillRect(packageObject.x + 9, packageObject.y, 4, packageObject.h);
  }
}

function drawHud() {
  ctx.fillStyle = "rgba(4,8,12,.85)";
  ctx.fillRect(0, 0, canvas.width, 52);
  ctx.fillStyle = "#fff";
  ctx.font = "16px system-ui";
  ctx.fillText(packageStatus, 16, 32);
  ctx.fillText("Press E to interact", 780, 32);
  ctx.fillStyle = "#53606b";
  ctx.fillRect(350, 18, 160, 12);
  ctx.fillStyle = noise > 70 ? "#ff5d67" : "#62d8ae";
  ctx.fillRect(350, 18, 160 * noise / 100, 12);
  ctx.fillStyle = "#fff";
  ctx.fillText(`Noise ${Math.round(noise)}%`, 520, 30);
  ctx.fillStyle = alertStatus === "ALARM" ? "#ff5d67" : "#62d8ae";
  ctx.fillText(alertStatus, 650, 30);
  ctx.fillStyle = "#fff";
  ctx.fillText(`Score ${score}  Time ${Math.floor(elapsed)}s`, 700, 50);
  ctx.fillText(`Interactions ${interactions}/${interactionLimit}`, 700, 95);
  ctx.fillStyle = "#53606b"; ctx.fillRect(700, 55, 180, 8);
  ctx.fillStyle = "#69aef8"; ctx.fillRect(700, 55, 180 * energy / 100, 8);
  ctx.fillStyle = "#fff"; ctx.fillText(`Energy ${Math.round(energy)}%`, 700, 78);
  ctx.fillStyle = "#53606b";
  ctx.fillRect(16, 58, 180, 8);
  ctx.fillStyle = "#67b7ff";
  ctx.fillRect(16, 58, packageStatus === "Package delivered" ? 180 : (packageObject.carried ? 90 : 25), 8);
}

function drawSensors() {
  ctx.save();
  sensors.forEach((sensor, index) => {
    sensor.angle = (sensor.angle || 0) + (index ? .012 : -.009);
    ctx.fillStyle = "rgba(255,196,74,.12)";
    ctx.beginPath();
    ctx.arc(sensor.x, sensor.y, sensor.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,196,74,.65)";
    ctx.beginPath();
    ctx.arc(sensor.x, sensor.y, sensor.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,196,74,.08)";
    ctx.beginPath();
    ctx.moveTo(sensor.x, sensor.y);
    ctx.arc(sensor.x, sensor.y, sensor.radius, sensor.angle - .35, sensor.angle + .35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffc44a";
    ctx.fillRect(sensor.x - 7, sensor.y - 7, 14, 14);
  });
  ctx.restore();
}

function drawObstacles() {
  ctx.fillStyle = "#78623e";
  creakTiles.forEach(tile => ctx.fillRect(tile.x, tile.y, tile.w, tile.h));
  ctx.fillStyle = "#d86b74";
  ctx.fillRect(guard.x, guard.y, guard.w, guard.h);
  ctx.fillStyle = "#fff";
  ctx.font = "12px system-ui";
  ctx.fillText("GUARD", guard.x - 6, guard.y - 5);
  closingDoor.phase += .012;
  closingDoor.h = 110 * (0.35 + 0.65 * (Math.sin(closingDoor.phase) > 0 ? 1 : 0));
  ctx.fillStyle = "#a66d42";
  ctx.fillRect(closingDoor.x, closingDoor.y, closingDoor.w, closingDoor.h);
}

function updateGuard(dt) {
  guard.x += guard.direction * 45 * dt;
  if (guard.x > guard.range[1] || guard.x < guard.range[0]) guard.direction *= -1;
  if (rectsOverlap(player, creakTiles.find(tile => rectsOverlap(player, tile)) || { x: -99, y: -99, w: 0, h: 0 })) noise = Math.max(noise, 28);
  if (rectsOverlap(player, guard)) player.x = Math.max(0, player.x - 35 * guard.direction);
  if (rectsOverlap(player, closingDoor)) player.x = Math.max(20, player.x - 20);
}

function updateNoise(dt) {
  let generated = 0;
  if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown || keys.a || keys.d || keys.w || keys.s) {
    generated = player.mode === "run" ? 30 : (player.mode === "crouch" ? 7 : 18);
  }
  sensors.forEach(sensor => {
    const distance = Math.hypot(player.x - sensor.x, player.y - sensor.y);
    if (distance < sensor.radius) {
      const detected = generated * (1 - distance / sensor.radius);
      noise = Math.max(noise, detected);
      if (detected > sensor.threshold) {
        alertStatus = "ALARM";
        alarmFlash = 1;
      }
    }
  });
  noise = Math.max(0, noise - 32 * dt);
  alarmFlash = Math.max(0, alarmFlash - dt);
  if (alarmFlash === 0 && noise < 10) alertStatus = "Sensors quiet";
}

function interact() {
  if (interactions >= interactionLimit) { packageStatus = "Interaction limit reached"; playTone(180, .12); return; }
  interactions++;
  const control = switches.find(s => rectsOverlap(player, s));
  if (control) {
    if (control.sequence === puzzleStep) {
      control.active = true;
      puzzleStep++;
      packageStatus = puzzleStep > switches.length ? "Puzzle complete" : `Activate switch ${puzzleStep}`;
      playTone(660);
    } else {
      packageStatus = `Wrong sequence - expected ${puzzleStep}`;
      playTone(180, .15);
    }
    return;
  }
  if (!packageObject.carried && rectsOverlap(player, packageObject)) {
    packageObject.carried = true;
    packageStatus = "Carrying package";
    playTone(520);
  } else if (packageObject.carried && rectsOverlap(player, warehouse.delivery)) {
    packageStatus = "Package delivered";
  } else if (packageObject.carried) {
    packageObject.carried = false;
    packageObject.x = player.x;
    packageObject.y = player.y + player.h;
    noise = Math.max(noise, player.mode === "crouch" ? 8 : 22);
    packageStatus = "Package dropped";
    playTone(220, .12);

  }

  function drawSwitches() {
    switches.forEach(control => {
      ctx.fillStyle = control.active ? "#62d8ae" : "#88939e";
      ctx.fillRect(control.x, control.y, control.w, control.h);
    });
  }

  function drawCameras() {
    cameras.forEach(camera => {
      camera.angle += .008;
      ctx.fillStyle = "rgba(255,70,90,.14)";
      ctx.beginPath();
      ctx.moveTo(camera.x, camera.y);
      ctx.arc(camera.x, camera.y, 150, camera.angle - .25, camera.angle + .25);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ef5b67";
      ctx.beginPath(); ctx.arc(camera.x, camera.y, 8, 0, Math.PI * 2); ctx.fill();
    });
  }
}

function update(dt) {
  let dx = 0, dy = 0;
  if (keys.ArrowLeft || keys.a) dx--;
  if (keys.ArrowRight || keys.d) dx++;
  if (keys.ArrowUp || keys.w) dy--;
  if (keys.ArrowDown || keys.s) dy++;
  if (dx || dy) {
    const length = Math.hypot(dx, dy); dx /= length; dy /= length;
    const oldX = player.x, oldY = player.y;
    player.mode = keys.control ? "run" : (keys.shift ? "crouch" : "walk");
    player.h = player.mode === "crouch" ? 22 : player.baseHeight;
    const moveSpeed = player.mode === "run" ? 220 : (player.mode === "crouch" ? 70 : 140);
    player.x += dx * moveSpeed * dt;
    if (!inCorridor(player) || warehouse.doors.some(r => rectsOverlap(player, r)) ||
      (currentLevel === 2 && puzzleStep <= switches.length && rectsOverlap(player, finalGate))) player.x = oldX;
    player.y += dy * moveSpeed * dt;
    if (!inCorridor(player) || warehouse.doors.some(r => rectsOverlap(player, r)) ||
      (currentLevel === 2 && puzzleStep <= switches.length && rectsOverlap(player, finalGate))) player.y = oldY;
    player.frame += dt * 8;
    if (player.mode === "run") energy = Math.max(0, energy - 18 * dt);
    else if (player.mode === "crouch") energy = Math.min(100, energy + 5 * dt);
  }
  if (player.mode !== "run") energy = Math.min(100, energy + 3 * dt);
  if (energy <= 0 && player.mode === "run") player.mode = "walk";
  if (!dx && !dy) { player.mode = "idle"; player.h = player.baseHeight; }
  updateNoise(dt);
  updateGuard(dt);
}

function loop(time) {
  const dt = Math.min((time - (loop.last || time)) / 1000, 0.035);
  loop.last = time;
  if (!paused) {
    update(dt);
    elapsed += dt;
    score = Math.max(0, score - dt * 2 - (alertStatus === "ALARM" ? dt * 10 : 0));
  }
  drawWarehouse();
  drawObstacles();
  drawSwitches();
  drawCameras();
  drawSensors();
  drawPackage();
  drawPlayer();
  drawHud();
  if (alarmFlash > 0) {
    ctx.fillStyle = `rgba(255,45,65,${Math.min(.18, alarmFlash * .18)})`;
    ctx.fillRect(0, 52, canvas.width, canvas.height - 52);
  }
  drawGuidance();
  requestAnimationFrame(loop);
}

function startGame() {
  menu.style.display = "none"; canvas.style.display = "block";
  document.getElementById("controls").style.display = "flex";
  if (!loopStarted) {
    loopStarted = true;
    requestAnimationFrame(loop);
  }
}

function startLevel2() {
  currentLevel = 2;
  warehouse.corridors.push({ x: 170, y: 420, w: 620, h: 90 });
  warehouse.doors.push({ x: 330, y: 180, w: 20, h: 70 });
  warehouse.delivery.x = 860;
  warehouse.delivery.y = 430;
  sensors.push({ x: 220, y: 465, radius: 85, threshold: 12 });
  startGame();
  document.getElementById("level2-button").style.display = "none";
}

function drawGuidance() {
  if (elapsed < 12 && packageStatus !== "Package delivered") {
    ctx.fillStyle = "rgba(0,0,0,.72)";
    ctx.fillRect(230, 430, 500, 80);
    ctx.fillStyle = "#fff";
    ctx.font = "16px system-ui";
    ctx.fillText("Move with WASD/Arrows • Shift crouches • Ctrl runs", 270, 460);
    ctx.fillText("E: pick up/drop • deliver the brown package", 270, 488);
  }
  if (packageStatus === "Package delivered") {
    ctx.fillStyle = "rgba(4,20,15,.92)";
    ctx.fillRect(280, 180, 400, 180);
    ctx.fillStyle = "#62d8ae";
    ctx.font = "32px system-ui";
    ctx.fillText("LEVEL 1 COMPLETE", 330, 235);
    ctx.fillStyle = "#fff";
    ctx.font = "16px system-ui";
    ctx.fillText(`Score: ${Math.round(score)}  Time: ${Math.floor(elapsed)}s`, 365, 275);
    ctx.fillText("Level 2 unlocked", 405, 310);
    document.getElementById("level2-button").style.display = "inline-block";
  }
  if (elapsed >= levelLimit || interactions >= interactionLimit) {
    ctx.fillStyle = "rgba(20,0,0,.88)";
    ctx.fillRect(300, 200, 360, 140);
    ctx.fillStyle = "#ff5d67";
    ctx.font = "30px system-ui";
    ctx.fillText("MISSION FAILED", 350, 250);
  }
}

window.addEventListener("keydown", e => {
  const key = e.key.toLower;
  keys[key] = true;
  if (key === "e") interact();
  if (key === "p") paused = !paused;
});
window.addEventListener("keyup", e => { keys[e.key.toLower] = false; });
startButton.addEventListener("click", startGame);
document.getElementById("pause-button").addEventListener("click", () => paused = !paused);
document.getElementById("restart-button").addEventListener("click", () => location.reload());
document.getElementById("level2-button").addEventListener("click", startLevel2);
