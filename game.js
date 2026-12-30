const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;

const startScreen = document.getElementById("startScreen");
const pauseScreen = document.getElementById("pauseScreen");
const keys = {};
let running = false;
let paused = false;
let matchOver = false;
let roundTime = 99;
let lastTime = 0;
let timerAccumulator = 0;
let particles = [];
let slashes = [];

const arena = { floor: 596 };

class Fighter {
  constructor(data) {
    Object.assign(this, data);
    this.w = 88;
    this.h = 150;
    this.vx = 0;
    this.vy = 0;
    this.health = 100;
    this.energy = 50;
    this.grounded = true;
    this.attacking = false;
    this.attackCooldown = 0;
    this.attackHit = false;
    this.hurt = 0;
    this.blocking = false;
  }

  update(dt, opponent) {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.hurt = Math.max(0, this.hurt - dt);
    this.vy += 1800 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.y + this.h >= arena.floor) {
      this.y = arena.floor - this.h;
      this.vy = 0;
      this.grounded = true;
    } else this.grounded = false;

    this.x = Math.max(35, Math.min(W - 35 - this.w, this.x));
    this.blocking = this.keys.block && this.grounded && !this.attacking && this.hurt <= 0;

    if (Math.abs(opponent.x - this.x) > 2) this.facing = opponent.x > this.x ? 1 : -1;
  }

  move(direction) {
    if (this.hurt > 0 || this.attacking) return;
    this.vx = direction * (this.blocking ? 180 : 330);
  }

  stop() { this.vx *= 0.15; }

  jump() {
    if (this.grounded && !this.attacking && this.hurt <= 0) {
      this.vy = -760;
      this.grounded = false;
    }
  }

  attack(type) {
    if (this.attacking || this.attackCooldown > 0 || this.hurt > 0) return;
    if (type === "burst" && this.energy < 100) return;

    this.attacking = true;
    this.attackHit = false;
    this.attackCooldown = type === "burst" ? 0.8 : 0.38;
    this.attackType = type;
    this.attackTimer = type === "burst" ? 0.42 : 0.22;
    if (type === "burst") this.energy = 0;

    slashes.push({
      x: this.x + this.w / 2 + this.facing * 60,
      y: this.y + 70,
      facing: this.facing,
      life: type === "burst" ? 0.42 : 0.18,
      burst: type === "burst",
      color: this.accent
    });
  }

  hit(opponent) {
    const reach = this.attackType === "burst" ? 175 : 105;
    const yDiff = Math.abs((this.y + 75) - (opponent.y + 75));
    const dx = (opponent.x + opponent.w / 2) - (this.x + this.w / 2);
    const inFront = dx * this.facing > 0;
    if (inFront && Math.abs(dx) < reach && yDiff < 115) {
      const damage = this.attackType === "burst" ? 16 : 7;
      if (opponent.blocking) {
        opponent.health -= damage * 0.25;
        opponent.vx = this.facing * 100;
      } else {
        opponent.health -= damage;
        opponent.hurt = this.attackType === "burst" ? 0.42 : 0.24;
        opponent.vx = this.facing * (this.attackType === "burst" ? 420 : 210);
      }
      opponent.energy = Math.min(100, opponent.energy + damage * 0.7);
      this.energy = Math.min(100, this.energy + damage * 1.5);
      for (let i = 0; i < 12; i++) spawnParticle(opponent.x + opponent.w / 2, opponent.y + 75, this.accent);
      shake = this.attackType === "burst" ? 14 : 5;
    }
  }
}

const pyra = new Fighter({
  name: "PYRA", x: 250, y: 446,
  accent: "#ff7043", dark: "#702d35",
  keys: { left: "a", right: "d", jump: "w", strike: "f", burst: "g", block: "s" }
});
const thael = new Fighter({
  name: "THAEL", x: 940, y: 446,
  accent: "#74d9f2", dark: "#2d687d",
  keys: { left: "arrowleft", right: "arrowright", jump: "arrowup", strike: "k", burst: "l", block: "arrowdown" }
});

let shake = 0;

function spawnParticle(x, y, color) {
  particles.push({
    x, y,
    vx: (Math.random() - 0.5) * 420,
    vy: (Math.random() - 0.8) * 350,
    life: 0.35 + Math.random() * 0.35,
    size: 3 + Math.random() * 7,
    color
  });
}

function drawBackdrop() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#19142d");
  sky.addColorStop(.55, "#5d3a50");
  sky.addColorStop(.56, "#302739");
  sky.addColorStop(1, "#15131d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(236, 190, 140, .08)";
  ctx.beginPath();
  ctx.arc(640, 275, 155, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#171321";
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(120, 380); ctx.lineTo(210, 440); ctx.lineTo(330, 330);
  ctx.lineTo(430, 430); ctx.lineTo(530, 350); ctx.lineTo(650, 440);
  ctx.lineTo(770, 315); ctx.lineTo(900, 430); ctx.lineTo(1040, 340);
  ctx.lineTo(1280, 470); ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#241e2d";
  ctx.fillRect(0, 470, W, 126);
  ctx.fillStyle = "#433b4a";
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(i * 180 - 40, 470, 15, 126);
  }

  ctx.fillStyle = "#15121b";
  ctx.fillRect(0, 596, W, 124);
  ctx.fillStyle = "#302a36";
  ctx.fillRect(0, 596, W, 8);

  ctx.globalAlpha = .25;
  ctx.fillStyle = "#b69b72";
  for (let i = 0; i < 55; i++) {
    const x = (i * 83) % W;
    const y = 170 + (i * 47) % 260;
    ctx.fillRect(x, y, i % 3 === 0 ? 3 : 1, 1);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = "#0c0b11";
  ctx.beginPath();
  ctx.moveTo(0, 596);
  ctx.lineTo(0, 540);
  ctx.lineTo(70, 540); ctx.lineTo(90, 596);
  ctx.moveTo(1280, 596); ctx.lineTo(1280, 530);
  ctx.lineTo(1190, 530); ctx.lineTo(1170, 596);
  ctx.fill();
}

function drawHud() {
  ctx.save();
  ctx.textAlign = "left";
  ctx.font = "700 24px Oswald";
  ctx.fillStyle = "#f5ead7";
  ctx.fillText("PYRA", 82, 55);
  ctx.fillText("THAEL", 1198, 55);

  ctx.fillStyle = "rgba(10,8,14,.75)";
  ctx.fillRect(80, 68, 440, 26);
  ctx.fillRect(760, 68, 440, 26);
  ctx.fillStyle = "#b94c4c";
  ctx.fillRect(84, 72, 432 * pyra.health / 100, 18);
  ctx.fillRect(764, 72, 432 * thael.health / 100, 18);

  ctx.fillStyle = "#d7aa63";
  ctx.fillRect(84, 102, 210 * pyra.energy / 100, 7);
  ctx.fillRect(984, 102, 210 * thael.energy / 100, 7);

  ctx.textAlign = "center";
  ctx.fillStyle = "#cdbb9a";
  ctx.font = "900 38px Cinzel";
  ctx.fillText(String(Math.ceil(roundTime)).padStart(2, "0"), 640, 92);
  ctx.restore();
}

function drawFighter(f) {
  ctx.save();
  ctx.translate(f.x + f.w / 2, f.y);
  ctx.scale(f.facing, 1);

  const bob = f.grounded ? Math.sin(performance.now() / 240 + f.x) * 2 : 0;
  ctx.translate(0, bob);

  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath();
  ctx.ellipse(0, 150 - bob, f.blocking ? 52 : 42, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = f.dark;
  ctx.beginPath();
  ctx.moveTo(-38, 130); ctx.lineTo(-28, 65); ctx.lineTo(28, 65); ctx.lineTo(38, 130); ctx.closePath();
  ctx.fill();

  ctx.fillStyle = f.attacking ? f.accent : "#b9a18a";
  ctx.beginPath();
  ctx.moveTo(-25, 68); ctx.lineTo(-44, 92); ctx.lineTo(-31, 108); ctx.lineTo(-7, 82); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(25, 68); ctx.lineTo(44, 92); ctx.lineTo(31, 108); ctx.lineTo(7, 82); ctx.closePath();
  ctx.fill();

  ctx.fillStyle = f.name === "PYRA" ? "#7e3437" : "#6f929d";
  ctx.fillRect(-28, 80, 56, 58);
  ctx.fillStyle = f.accent;
  ctx.fillRect(-4, 82, 8, 54);

  ctx.fillStyle = f.name === "PYRA" ? "#d4a181" : "#bfcfd1";
  ctx.beginPath();
  ctx.arc(0, 42, 25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = f.name === "PYRA" ? "#55202a" : "#d8e5e7";
  ctx.beginPath();
  ctx.moveTo(-27, 38); ctx.lineTo(-20, 5); ctx.lineTo(0, 17); ctx.lineTo(20, 5); ctx.lineTo(27, 38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = f.accent;
  ctx.fillRect(-14, 43, 7, 3);
  ctx.fillRect(7, 43, 7, 3);

  if (f.blocking) {
    ctx.strokeStyle = f.accent;
    ctx.globalAlpha = .8;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(46, 78, 38, -1.1, 1.1);
    ctx.stroke();
  }

  if (f.attacking) {
    const armReach = f.attackType === "burst" ? 82 : 55;
    ctx.strokeStyle = f.accent;
    ctx.lineWidth = f.attackType === "burst" ? 12 : 8;
    ctx.beginPath();
    ctx.moveTo(12, 82);
    ctx.lineTo(armReach, 70);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEffects(dt) {
  particles = particles.filter(p => p.life > 0);
  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 700 * dt;
    ctx.globalAlpha = Math.min(1, p.life * 3);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }

  slashes = slashes.filter(s => s.life > 0);
  for (const s of slashes) {
    s.life -= dt;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.facing, 1);
    ctx.globalAlpha = Math.max(0, s.life * 3);
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.burst ? 14 : 8;
    ctx.beginPath();
    ctx.arc(0, 0, s.burst ? 90 : 48, -1.1, 1.1);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function processInput(f, dt) {
  if (keys[f.keys.left]) f.move(-1);
  else if (keys[f.keys.right]) f.move(1);
  else f.stop();

  if (keys[f.keys.jump] && f.grounded) f.jump();
  if (keys[f.keys.strike]) f.attack("strike");
  if (keys[f.keys.burst]) f.attack("burst");
}

function checkAttacks() {
  for (const f of [pyra, thael]) {
    if (f.attacking) {
      f.attackTimer -= 1 / 60;
      if (!f.attackHit && f.attackTimer < (f.attackType === "burst" ? 0.25 : 0.12)) {
        f.attackHit = true;
        f.hit(f === pyra ? thael : pyra);
      }
      if (f.attackTimer <= 0) f.attacking = false;
    }
  }
}

function update(dt) {
  if (!running || paused || matchOver) return;
  dt = Math.min(dt, 0.033);
  processInput(pyra, dt);
  processInput(thael, dt);
  pyra.update(dt, thael);
  thael.update(dt, pyra);
  checkAttacks();

  const overlap = pyra.x + pyra.w - thael.x;
  if (overlap > 0) {
    const push = overlap / 2;
    pyra.x -= push;
    thael.x += push;
  }

  timerAccumulator += dt;
  if (timerAccumulator >= 1) {
    timerAccumulator -= 1;
    roundTime--;
  }

  if (roundTime <= 0) {
    roundTime = 0;
    endMatch(pyra.health >= thael.health ? pyra : thael);
  } else if (pyra.health <= 0 || thael.health <= 0) {
    pyra.health = Math.max(0, pyra.health);
    thael.health = Math.max(0, thael.health);
    endMatch(pyra.health > thael.health ? pyra : thael);
  }

  shake *= 0.82;
  if (shake < 0.2) shake = 0;
}

function endMatch(winner) {
  if (matchOver) return;
  matchOver = true;
  setTimeout(() => {
    ctx.save();
    ctx.fillStyle = "rgba(8,7,12,.72)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#dcbf87";
    ctx.font = "900 72px Cinzel";
    ctx.fillText(`${winner.name} WINS`, W / 2, H / 2);
    ctx.fillStyle = "#eae0cb";
    ctx.font = "700 18px Oswald";
    ctx.fillText("PRESS ENTER TO REMATCH", W / 2, H / 2 + 55);
    ctx.restore();
  }, 250);
}

function resetMatch() {
  pyra.x = 250; pyra.y = 446; pyra.health = 100; pyra.energy = 50;
  thael.x = 940; thael.y = 446; thael.health = 100; thael.energy = 50;
  pyra.vx = pyra.vy = 0; thael.vx = thael.vy = 0;
  pyra.attacking = thael.attacking = false;
  pyra.hurt = thael.hurt = 0;
  roundTime = 99;
  timerAccumulator = 0;
  matchOver = false;
  particles = [];
  slashes = [];
}

function loop(timestamp) {
  const dt = (timestamp - lastTime) / 1000 || 0;
  lastTime = timestamp;
  update(dt);

  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  drawBackdrop();
  drawHud();
  drawFighter(pyra);
  drawFighter(thael);
  drawEffects(dt);
  ctx.restore();

  if (matchOver) {
    ctx.fillStyle = "rgba(8,7,12,.72)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    const winner = pyra.health > thael.health ? pyra : thael;
    ctx.fillStyle = "#dcbf87";
    ctx.font = "900 72px Cinzel";
    ctx.fillText(`${winner.name} WINS`, W / 2, H / 2);
    ctx.fillStyle = "#eae0cb";
    ctx.font = "700 18px Oswald";
    ctx.fillText("PRESS ENTER TO REMATCH", W / 2, H / 2 + 55);
  }
  requestAnimationFrame(loop);
}

document.getElementById("startButton").addEventListener("click", () => {
  startScreen.classList.add("hidden");
  running = true;
  resetMatch();
});

document.getElementById("pauseButton").addEventListener("click", () => {
  if (!running) return;
  paused = true;
  pauseScreen.classList.remove("hidden");
});

document.getElementById("resumeButton").addEventListener("click", () => {
  paused = false;
  pauseScreen.classList.add("hidden");
});

document.getElementById("restartButton").addEventListener("click", () => {
  resetMatch();
  paused = false;
  pauseScreen.classList.add("hidden");
});

window.addEventListener("keydown", e => {
  const key = e.key.toLowerCase();
  keys[key] = true;
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) e.preventEventDefault?.();
  if (e.key === "Enter" && matchOver) resetMatch();
  if (e.key === "Escape" && running) {
    paused = !paused;
    pauseScreen.classList.toggle("hidden", !paused);
  }
});

window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });

resetMatch();
requestAnimationFrame(loop);
