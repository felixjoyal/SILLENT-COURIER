const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const menu = document.getElementById("menu");
const startButton = document.getElementById("start-button");

const warehouse = {
  corridors: [
    { x: 0, y: 70, w: 960, h: 110 },
    { x: 0, y: 250, w: 960, h: 110 },
    { x: 80, y: 180, w: 110, h: 70 },
    { x: 770, y: 180, w: 110, h: 70 }
  ],
  doors: [
    { x: 470, y: 70, w: 20, h: 110 },
    { x: 470, y: 250, w: 20, h: 110 }
  ],
  delivery: { x: 850, y: 95, w: 70, h: 55 }
};

function drawWarehouse() {
  ctx.fillStyle = "#111820";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#2d3b46";
  warehouse.corridors.forEach(r => ctx.fillRect(r.x, r.y, r.w, r.h));
  ctx.fillStyle = "#8a6542";
  warehouse.doors.forEach(r => ctx.fillRect(r.x, r.y, r.w, r.h));
  ctx.fillStyle = "#35b87b";
  ctx.fillRect(warehouse.delivery.x, warehouse.delivery.y, warehouse.delivery.w, warehouse.delivery.h);
  ctx.fillStyle = "#dff";
  ctx.fillText("DELIVERY", warehouse.delivery.x + 5, warehouse.delivery.y + 32);
  ctx.fillStyle = "#7e8b96";
  ctx.font = "16px system-ui";
  ctx.fillText("Level 1 warehouse", 20, 40);
}

function startGame() {
  menu.style.display = "none";
  canvas.style.display = "block";
  drawWarehouse();
}

startButton.addEventListener("click", startGame);
