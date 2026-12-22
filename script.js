const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const menu = document.getElementById("menu");
const startButton = document.getElementById("start-button");

const warehouse = {
  corridors: [{ x: 0, y: 70, w: 960, h: 110 }, { x: 0, y: 250, w: 960, h: 110 }, { x: 80, y: 180, w: 110, h: 70 }, { x: 770, y: 180, w: 110, h: 70 }],
  doors: [{ x: 470, y: 70, w: 20, h: 110 }, { x: 470, y: 250, w: 20, h: 110 }],
  delivery: { x: 850, y: 95, w: 70, h: 55 }
};
const player = { x: 35, y: 95, w: 24, h: 34, speed: 140, frame: 0 };
const packageObject = { x: 210, y: 105, w: 22, h: 20, carried: false };
let packageStatus = "Package ready";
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
}

function interact() {
  if (!packageObject.carried && rectsOverlap(player, packageObject)) {
    packageObject.carried = true;
    packageStatus = "Carrying package";
  } else if (packageObject.carried && rectsOverlap(player, warehouse.delivery)) {
    packageStatus = "Package delivered";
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
    player.x += dx * player.speed * dt;
    if (!inCorridor(player) || warehouse.doors.some(r => rectsOverlap(player, r))) player.x = oldX;
    player.y += dy * player.speed * dt;
    if (!inCorridor(player) || warehouse.doors.some(r => rectsOverlap(player, r))) player.y = oldY;
    player.frame += dt * 8;
  }
}

function loop(time) {
  const dt = Math.min((time - (loop.last || time)) / 1000, 0.035);
  loop.last = time;
  update(dt);
  drawWarehouse();
  drawPackage();
  drawPlayer();
  drawHud();
  requestAnimationFrame(loop);
}

function startGame() {
  menu.style.display = "none"; canvas.style.display = "block";
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", e => {
  const key = e.key.toLower;
  keys[key] = true;
  if (key === "e") interact();
});
window.addEventListener("keyup", e => { keys[e.key.toLower] = false; });
startButton.addEventListener("click", startGame);
