const canvas = document.getElementById("maze");
const ctx = canvas.getContext("2d");

function drawMaze() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const w = rect.width;
  const h = rect.height;
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = "#6f91b7";

  const sx = w / 900;
  const sy = h / 150;
  ctx.save();
  ctx.scale(sx, sy);

  const paths = [
    "M35 88H82V42H132V88H180V24H245V88H294V56H370V88H432V24H506V88H565V42H628V88H707V56H760V88H840V42H870",
    "M82 88V116H132V88",
    "M180 24V88H245",
    "M294 56V116H370",
    "M432 24V88H506",
    "M565 42V88H628",
    "M707 56V116H760",
    "M840 42V88H870"
  ];

  ctx.beginPath();
  for (const path of paths) {
    const p = new Path2D(path);
    ctx.stroke(p);
  }

  ctx.fillStyle = "#f4a52b";
  ctx.strokeStyle = "#d9891d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(618, 88, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ff50b4";
  ctx.strokeStyle = "#b72578";
  ctx.beginPath();
  ctx.moveTo(690, 72);
  ctx.quadraticCurveTo(698, 68, 706, 72);
  ctx.lineTo(706, 88);
  ctx.quadraticCurveTo(698, 94, 690, 88);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#19c6a7";
  ctx.beginPath();
  ctx.moveTo(735, 78);
  ctx.quadraticCurveTo(744, 68, 753, 78);
  ctx.lineTo(751, 92);
  ctx.quadraticCurveTo(743, 98, 735, 92);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  ctx.fillStyle = "#19dfbd";
  ctx.fillRect(w * .22, h * .73, 7, 7);
  ctx.fillStyle = "#ad42d7";
  ctx.fillRect(w * .29, h * .78, 7, 7);
  ctx.fillStyle = "#19dfbd";
  ctx.fillRect(w * .48, h * .73, 7, 7);
  ctx.fillRect(w * .62, h * .71, 7, 7);
  ctx.fillRect(w * .71, h * .73, 7, 7);
}

drawMaze();
window.addEventListener("resize", drawMaze);

document.querySelector(".download-button").addEventListener("click", () => {
  const button = document.querySelector(".download-button");
  button.textContent = "Downloaded";
  setTimeout(() => { button.textContent = "Download"; }, 1600);
});
