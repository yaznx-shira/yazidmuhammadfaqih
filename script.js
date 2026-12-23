const tabs = document.querySelectorAll(".game-tab");
const panels = document.querySelectorAll(".game-panel");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => item.classList.remove("active"));
    panels.forEach((panel) => panel.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`${tab.dataset.game}Panel`).classList.add("active");
  });
});

let soundEnabled = true;
const soundButton = document.getElementById("soundButton");
const soundIcon = document.getElementById("soundIcon");
soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundIcon.textContent = soundEnabled ? "♪" : "×";
  soundButton.setAttribute("aria-label", soundEnabled ? "Matikan suara" : "Nyalakan suara");
});

function tone(frequency, duration = 0.07) {
  if (!soundEnabled) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const context = tone.context || (tone.context = new AudioContext());
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = frequency;
  oscillator.type = "sine";
  gain.gain.setValueAtTime(0.035, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + duration);
}

const pacmanCanvas = document.getElementById("pacmanCanvas");
const pacmanCtx = pacmanCanvas.getContext("2d");
const pacmanScoreEl = document.getElementById("pacmanScore");
const pacmanLivesEl = document.getElementById("pacmanLives");
const pacmanOverlay = document.getElementById("pacmanOverlay");
const pacmanOverlayTitle = document.getElementById("pacmanOverlayTitle");

const map = [
  "#####################",
  "#.........#.........#",
  "#.###.###.#.###.###.#",
  "#...................#",
  "#.###.#.#####.#.###.#",
  "#.....#...#...#.....#",
  "#####.### # ###.#####",
  "    #.#       #.#    ",
  "#####.# ## ## #.#####",
  "     .  #   #  .     ",
  "#####.# ##### #.#####",
  "    #.#       #.#    ",
  "#####.# ##### #.#####",
  "#.........#.........#",
  "#.###.###.#.###.###.#",
  "#...#.....P.....#...#",
  "###.#.#.#####.#.#.###",
  "#.....#...#...#.....#",
  "#.######### ########.#",
  "#...................#",
  "#####################",
];

const pacRows = map.length;
const pacCols = 21;
const pacTile = pacmanCanvas.width / pacCols;
let pacDots = new Set();
let pacman = { x: 9, y: 15, dir: "left", nextDir: "left", mouth: 0 };
let pacGhosts = [];
let pacScore = 0;
let pacLives = 3;
let pacRunning = false;
let pacAnimation = null;
let pacLastMove = 0;

function preparePacman() {
  pacDots = new Set();
  for (let y = 0; y < pacRows; y++) {
    for (let x = 0; x < pacCols; x++) {
      const cell = map[y]?.[x];
      if (cell === "." || cell === "P") pacDots.add(`${x},${y}`);
    }
  }
  pacman = { x: 9, y: 15, dir: "left", nextDir: "left", mouth: 0 };
  pacGhosts = [
    { x: 10, y: 9, color: "#ff5d75", dir: "left" },
    { x: 8, y: 9, color: "#55d7e8", dir: "right" },
  ];
  pacScore = 0;
  pacLives = 3;
  pacmanScoreEl.textContent = "0";
  updatePacmanLives();
  drawPacman();
}

function updatePacmanLives() {
  [...pacmanLivesEl.children].forEach((life, index) => {
    life.classList.toggle("lost", index >= pacLives);
  });
}

function pacIsWall(x, y) {
  if (x < 0 || x >= pacCols || y < 0 || y >= pacRows) return true;
  const row = map[y];
  return !row || row[x] === "#" || row[x] === " ";
}

function pacCanMove(entity, dir) {
  const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
  let x = entity.x + delta[0];
  let y = entity.y + delta[1];
  if (x < 0) x = pacCols - 1;
  if (x >= pacCols) x = 0;
  return !pacIsWall(x, y);
}

function movePacman() {
  if (pacCanMove(pacman, pacman.nextDir)) pacman.dir = pacman.nextDir;
  if (pacCanMove(pacman, pacman.dir)) {
    const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[pacman.dir];
    pacman.x += delta[0];
    pacman.y += delta[1];
    if (pacman.x < 0) pacman.x = pacCols - 1;
    if (pacman.x >= pacCols) pacman.x = 0;
  }

  const dotKey = `${pacman.x},${pacman.y}`;
  if (pacDots.delete(dotKey)) {
    pacScore += 10;
    pacmanScoreEl.textContent = pacScore;
    tone(430 + (pacScore % 100), 0.04);
  }
  pacman.mouth = (pacman.mouth + 1) % 2;

  if (pacDots.size === 0) {
    endPacman(true);
  }
}

function moveGhosts() {
  pacGhosts.forEach((ghost) => {
    const dirs = ["up", "down", "left", "right"].filter((dir) => pacCanMove(ghost, dir));
    let choices = dirs;
    if (Math.random() < 0.72) {
      choices = dirs.filter((dir) => {
        const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
        const dx = pacman.x - (ghost.x + delta[0]);
        const dy = pacman.y - (ghost.y + delta[1]);
        return Math.abs(dx) + Math.abs(dy) < Math.abs(pacman.x - ghost.x) + Math.abs(pacman.y - ghost.y);
      });
      if (!choices.length) choices = dirs;
    }
    if (choices.length) ghost.dir = choices[Math.floor(Math.random() * choices.length)];
    if (pacCanMove(ghost, ghost.dir)) {
      const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[ghost.dir];
      ghost.x += delta[0];
      ghost.y += delta[1];
      if (ghost.x < 0) ghost.x = pacCols - 1;
      if (ghost.x >= pacCols) ghost.x = 0;
    }
  });

  if (pacGhosts.some((ghost) => ghost.x === pacman.x && ghost.y === pacman.y)) {
    pacLives -= 1;
    updatePacmanLives();
    tone(110, 0.18);
    if (pacLives <= 0) {
      endPacman(false);
    } else {
      pacman.x = 9;
      pacman.y = 15;
      pacman.dir = pacman.nextDir = "left";
    }
  }
}

function drawPacman() {
  pacmanCtx.fillStyle = "#080a15";
  pacmanCtx.fillRect(0, 0, pacmanCanvas.width, pacmanCanvas.height);

  for (let y = 0; y < pacRows; y++) {
    for (let x = 0; x < pacCols; x++) {
      if (pacIsWall(x, y)) {
        if (map[y]?.[x] !== " " && map[y]?.[x] !== undefined) {
          pacmanCtx.fillStyle = "#252b76";
          pacmanCtx.fillRect(x * pacTile + 2, y * pacTile + 2, pacTile - 4, pacTile - 4);
          pacmanCtx.strokeStyle = "#5860c8";
          pacmanCtx.lineWidth = 1;
          pacmanCtx.strokeRect(x * pacTile + 3, y * pacTile + 3, pacTile - 6, pacTile - 6);
        }
      }
    }
  }

  pacDots.forEach((key) => {
    const [x, y] = key.split(",").map(Number);
    pacmanCtx.fillStyle = "#ffe6a3";
    pacmanCtx.beginPath();
    pacmanCtx.arc(x * pacTile + pacTile / 2, y * pacTile + pacTile / 2, 2.5, 0, Math.PI * 2);
    pacmanCtx.fill();
  });

  const px = pacman.x * pacTile + pacTile / 2;
  const py = pacman.y * pacTile + pacTile / 2;
  const mouth = pacman.mouth ? 0.22 : 0.08;
  const angles = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
  pacmanCtx.fillStyle = "#ffd84d";
  pacmanCtx.beginPath();
  pacmanCtx.moveTo(px, py);
  pacmanCtx.arc(px, py, pacTile * 0.42, angles[pacman.dir] + mouth * Math.PI, angles[pacman.dir] + (2 - mouth) * Math.PI);
  pacmanCtx.closePath();
  pacmanCtx.fill();

  pacGhosts.forEach((ghost) => {
    const gx = ghost.x * pacTile + pacTile / 2;
    const gy = ghost.y * pacTile + pacTile / 2;
    pacmanCtx.fillStyle = ghost.color;
    pacmanCtx.beginPath();
    pacmanCtx.arc(gx, gy - 2, pacTile * 0.38, Math.PI, 0);
    pacmanCtx.lineTo(gx + pacTile * 0.38, gy + pacTile * 0.38);
    pacmanCtx.lineTo(gx + pacTile * 0.18, gy + pacTile * 0.24);
    pacmanCtx.lineTo(gx, gy + pacTile * 0.38);
    pacmanCtx.lineTo(gx - pacTile * 0.18, gy + pacTile * 0.24);
    pacmanCtx.lineTo(gx - pacTile * 0.38, gy + pacTile * 0.38);
    pacmanCtx.closePath();
    pacmanCtx.fill();
    pacmanCtx.fillStyle = "#fff";
    pacmanCtx.beginPath();
    pacmanCtx.arc(gx - 4, gy - 3, 3, 0, Math.PI * 2);
    pacmanCtx.arc(gx + 4, gy - 3, 3, 0, Math.PI * 2);
    pacmanCtx.fill();
  });
}

function pacmanLoop(time) {
  if (!pacRunning) return;
  if (time - pacLastMove > 150) {
    movePacman();
    moveGhosts();
    drawPacman();
    pacLastMove = time;
  }
  pacAnimation = requestAnimationFrame(pacmanLoop);
}

function startPacman() {
  if (!pacRunning) {
    pacRunning = true;
    pacmanOverlay.classList.add("hidden");
    pacLastMove = performance.now();
    pacAnimation = requestAnimationFrame(pacmanLoop);
  }
}

function endPacman(won) {
  pacRunning = false;
  cancelAnimationFrame(pacAnimation);
  pacmanOverlayTitle.textContent = won ? "MENANG!" : "GAME OVER";
  document.getElementById("pacmanStart").textContent = "Main Lagi";
  pacmanOverlay.classList.remove("hidden");
  tone(won ? 660 : 130, 0.25);
}

preparePacman();
document.getElementById("pacmanStart").addEventListener("click", () => {
  if (pacDots.size === 0 || pacLives <= 0) preparePacman();
  startPacman();
});
document.getElementById("pacmanRestart").addEventListener("click", () => {
  preparePacman();
  pacmanOverlayTitle.textContent = "SIAP?";
  document.getElementById("pacmanStart").textContent = "Mulai";
  pacmanOverlay.classList.remove("hidden");
});

const snakeCanvas = document.getElementById("snakeCanvas");
const snakeCtx = snakeCanvas.getContext("2d");
const snakeScoreEl = document.getElementById("snakeScore");
const snakeBestEl = document.getElementById("snakeBest");
const snakeOverlay = document.getElementById("snakeOverlay");
const snakeOverlayTitle = document.getElementById("snakeOverlayTitle");
const snakeGrid = 20;
const snakeTile = snakeCanvas.width / snakeGrid;
let snake = [];
let snakeFood = { x: 15, y: 10 };
let snakeDir = { x: 1, y: 0 };
let snakeNextDir = { x: 1, y: 0 };
let snakeScore = 0;
let snakeBest = Number(localStorage.getItem("snakeBest") || 0);
let snakeRunning = false;
let snakeTimer = null;

snakeBestEl.textContent = snakeBest;

function resetSnake() {
  snake = [
    { x: 8, y: 10 },
    { x: 7, y: 10 },
    { x: 6, y: 10 },
  ];
  snakeDir = { x: 1, y: 0 };
  snakeNextDir = { x: 1, y: 0 };
  snakeScore = 0;
  snakeScoreEl.textContent = "0";
  placeSnakeFood();
  drawSnake();
}

function placeSnakeFood() {
  do {
    snakeFood = {
      x: Math.floor(Math.random() * snakeGrid),
      y: Math.floor(Math.random() * snakeGrid),
    };
  } while (snake.some((part) => part.x === snakeFood.x && part.y === snakeFood.y));
}

function drawSnake() {
  snakeCtx.fillStyle = "#080a15";
  snakeCtx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);
  snakeCtx.strokeStyle = "rgba(255,255,255,0.025)";
  snakeCtx.lineWidth = 1;
  for (let i = 1; i < snakeGrid; i++) {
    snakeCtx.beginPath();
    snakeCtx.moveTo(i * snakeTile, 0);
    snakeCtx.lineTo(i * snakeTile, snakeCanvas.height);
    snakeCtx.stroke();
    snakeCtx.beginPath();
    snakeCtx.moveTo(0, i * snakeTile);
    snakeCtx.lineTo(snakeCanvas.width, i * snakeTile);
    snakeCtx.stroke();
  }

  snakeCtx.fillStyle = "#ff5d75";
  snakeCtx.beginPath();
  snakeCtx.arc(
    snakeFood.x * snakeTile + snakeTile / 2,
    snakeFood.y * snakeTile + snakeTile / 2,
    snakeTile * 0.34,
    0,
    Math.PI * 2,
  );
  snakeCtx.fill();
  snakeCtx.fillStyle = "#ffb3c0";
  snakeCtx.beginPath();
  snakeCtx.arc(snakeFood.x * snakeTile + 10, snakeFood.y * snakeTile + 8, 2.5, 0, Math.PI * 2);
  snakeCtx.fill();

  snake.forEach((part, index) => {
    const inset = index === 0 ? 1 : 2;
    snakeCtx.fillStyle = index === 0 ? "#67df98" : "#42c77b";
    snakeCtx.beginPath();
    snakeCtx.roundRect(
      part.x * snakeTile + inset,
      part.y * snakeTile + inset,
      snakeTile - inset * 2,
      snakeTile - inset * 2,
      index === 0 ? 7 : 5,
    );
    snakeCtx.fill();
  });

  if (snake.length) {
    const head = snake[0];
    const cx = head.x * snakeTile + snakeTile / 2;
    const cy = head.y * snakeTile + snakeTile / 2;
    const eyeOffset = 5;
    snakeCtx.fillStyle = "#163828";
    snakeCtx.beginPath();
    if (snakeDir.x !== 0) {
      snakeCtx.arc(cx + (snakeDir.x * eyeOffset), cy - 5, 2, 0, Math.PI * 2);
      snakeCtx.arc(cx + (snakeDir.x * eyeOffset), cy + 5, 2, 0, Math.PI * 2);
    } else {
      snakeCtx.arc(cx - 5, cy + (snakeDir.y * eyeOffset), 2, 0, Math.PI * 2);
      snakeCtx.arc(cx + 5, cy + (snakeDir.y * eyeOffset), 2, 0, Math.PI * 2);
    }
    snakeCtx.fill();
  }
}

function snakeStep() {
  if (!snakeRunning) return;
  snakeDir = snakeNextDir;
  const head = snake[0];
  const next = { x: head.x + snakeDir.x, y: head.y + snakeDir.y };

  if (
    next.x < 0 ||
    next.x >= snakeGrid ||
    next.y < 0 ||
    next.y >= snakeGrid ||
    snake.some((part) => part.x === next.x && part.y === next.y)
  ) {
    endSnake();
    return;
  }

  snake.unshift(next);
  if (next.x === snakeFood.x && next.y === snakeFood.y) {
    snakeScore += 10;
    snakeScoreEl.textContent = snakeScore;
    if (snakeScore > snakeBest) {
      snakeBest = snakeScore;
      snakeBestEl.textContent = snakeBest;
      localStorage.setItem("snakeBest", String(snakeBest));
    }
    tone(540, 0.08);
    placeSnakeFood();
  } else {
    snake.pop();
  }
  drawSnake();
}

function startSnake() {
  if (!snakeRunning) {
    snakeRunning = true;
    snakeOverlay.classList.add("hidden");
    clearInterval(snakeTimer);
    snakeTimer = setInterval(snakeStep, 120);
  }
}

function endSnake() {
  snakeRunning = false;
  clearInterval(snakeTimer);
  snakeOverlayTitle.textContent = "GAME OVER";
  document.getElementById("snakeStart").textContent = "Main Lagi";
  snakeOverlay.classList.remove("hidden");
  tone(120, 0.22);
}

resetSnake();
document.getElementById("snakeStart").addEventListener("click", () => {
  if (!snakeRunning && snakeOverlayTitle.textContent === "GAME OVER") resetSnake();
  startSnake();
});
document.getElementById("snakeRestart").addEventListener("click", () => {
  clearInterval(snakeTimer);
  snakeRunning = false;
  resetSnake();
  snakeOverlayTitle.textContent = "SIAP?";
  document.getElementById("snakeStart").textContent = "Mulai";
  snakeOverlay.classList.remove("hidden");
});

function setDirection(game, dir) {
  const directions = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  if (game === "snake") {
    const next = directions[dir];
    if (next.x !== -snakeDir.x || next.y !== -snakeDir.y) snakeNextDir = next;
  } else {
    pacman.nextDir = dir;
  }
}

document.querySelectorAll("[data-snake-dir]").forEach((button) => {
  button.addEventListener("click", () => setDirection("snake", button.dataset.snakeDir));
});
document.querySelectorAll("[data-pacman-dir]").forEach((button) => {
  button.addEventListener("click", () => setDirection("pacman", button.dataset.pacmanDir));
});

window.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
  };
  const dir = keyMap[event.key];
  if (!dir) return;
  event.preventDefault();
  const activeGame = document.querySelector(".game-tab.active").dataset.game;
  setDirection(activeGame, dir);
});
