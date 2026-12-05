"use strict";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d", { alpha: false });
const $ = (id) => document.getElementById(id);
const floor = 201;
const height = 240;

const trails = [
  {
    name: "Fern Hollow", length: 1650, gate: 1570, checkpoint: 887,
    ground: [[0,354],[421,714],[791,1059],[1140,1375],[1450,1650]],
    ledges: [[118,160,58],[203,130,62],[290,159,61],[451,158,56],[546,130,67],[655,158,56],[820,152,62],[917,123,69],[1004,156,54],[1170,152,64],[1275,129,65],[1470,150,53]],
    enemies: [[269,346],[482,600],[851,971],[1180,1328]],
    thorns: [],
    palette: ["#293946","#84916a","#5a795e","#446650","#315e48","#214b39","#153e30","#a9b964","#618645","#835b46","#553d3b","#e4cc8f"],
  },
  {
    name: "Amber Canopy", length: 1820, gate: 1740, checkpoint: 941,
    ground: [[0,270],[353,570],[659,840],[920,1132],[1220,1470],[1559,1820]],
    ledges: [[84,157,65],[190,120,63],[286,151,54],[420,148,72],[528,122,49],[604,156,44],[704,137,65],[849,150,52],[973,155,69],[1074,122,55],[1153,155,49],[1256,152,60],[1367,124,60],[1490,147,56],[1620,145,67]],
    enemies: [[161,260],[407,536],[754,823],[1017,1114],[1300,1380],[1612,1705]],
    thorns: [[355,24],[680,29],[1085,30],[1408,28]],
    palette: ["#543449","#d59568","#af735c","#8b594f","#6d5149","#564439","#3e3f35","#ddaf57","#a17647","#865349","#573746","#f7d591"],
  },
  {
    name: "Moonroot Ruins", length: 1910, gate: 1820, checkpoint: 990,
    ground: [[0,249],[340,531],[624,801],[897,1120],[1215,1390],[1481,1658],[1742,1910]],
    ledges: [[92,155,62],[178,122,57],[261,159,55],[371,146,59],[465,118,59],[548,156,64],[654,152,59],[747,120,52],[822,154,54],[929,155,64],[1038,124,61],[1138,150,56],[1258,145,59],[1355,117,48],[1411,154,53],[1512,147,55],[1600,122,52],[1670,154,56],[1762,156,47]],
    enemies: [[149,231],[379,487],[675,786],[997,1096],[1257,1365],[1507,1620]],
    thorns: [[187,25],[474,33],[727,26],[1050,33],[1325,28],[1590,23]],
    palette: ["#24253e","#625b87","#5a638a","#464c72","#415a6b","#304755","#243849","#a5b6a9","#658288","#5d556b","#423852","#ead7b5"],
  },
];

const courier = [
  ".....kk........", "....kllk.......", "...kllmmk......",
  "..kllmmmk......", ".kllllmmkkkk...", "kkkkkkkkllllk..",
  "..ktpptkkkkk...", "..ktpppkeptk...", "...kpppkeptk...",
  "...kctttppk....", "..kcckkkkk.....", "..kccchhk......",
  ".khcchhhhk.....", ".khhhckhhpk....", "..khhckkkk.....",
  "...kkkkhk......", "...khhkhhk.....", "..kkkkkkkk.....",
];
const heroColors = { k:"#212b26", l:"#add672", m:"#70a050", t:"#ce8851", p:"#f5c588", e:"#333026", c:"#f39357", h:"#587f65" };

let stage = 0;
let level, player, platforms, seeds, enemies, particles;
let camera = 0;
let checkpoint = false;
let hearts = 3;
let total = 0;
let state = "title";
let time = 0;
let jumpBuffer = 0;
let soundOn = false;
let audioContext;
let scenery;
const pressed = new Map();
const touching = new Map();

function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
}
function polygon(points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x,y], i) => { if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.closePath();
  ctx.fill();
}
function noise(x) {
  const n = Math.sin(x * 46.73 + 19.78) * 71234.73;
  return n - Math.floor(n);
}
function resize() {
  const width = Math.round(height * canvas.clientWidth / canvas.clientHeight);
  if (canvas.width === width) return;
  canvas.width = width;
  ctx.imageSmoothingEnabled = false;
  makeScenery();
  if (player) camera = cameraTarget();
}
new ResizeObserver(resize).observe(canvas);

function makeScenery() {
  scenery = document.createElement("canvas");
  scenery.width = canvas.width;
  scenery.height = height;
  const skyCtx = scenery.getContext("2d");
  const sky = skyCtx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, level.palette[0]);
  sky.addColorStop(1, level.palette[1]);
  skyCtx.fillStyle = sky;
  skyCtx.fillRect(0, 0, scenery.width, height);
}

function buildTrail() {
  level = trails[stage];
  platforms = [
    ...level.ground.map(([start,end]) => ({ x:start, y:floor, w:end-start, h:55, ground:true })),
    ...level.ledges.map(([x,y,w]) => ({ x,y,w,h:16,ground:false })),
  ];
  seeds = [];
  for (const [x, y, w] of level.ledges) {
    const count = Math.floor(w / 17);
    for (let i = 0; i < count; i++) {
      seeds.push({ x: x + w/2 + (i - (count-1)/2) * 15, y:y-12, taken:false });
    }
  }
  for (const [start, end] of level.ground) {
    if (start === 0) {
      for (let i = 0; i < 4; i++) seeds.push({ x:89 + i * 13, y:187, taken:false });
    } else {
      seeds.push({ x:start+32, y:188, taken:false }, { x:end-27, y:188, taken:false });
    }
  }
  enemies = level.enemies.map(([left,right]) => ({ x:(left+right)/2, left,right, dir:-1, alive:true }));
  checkpoint = false;
  particles = [];
  makeScenery();
  spawn(false);
  $("world-name").textContent = level.name.toUpperCase();
  syncHUD();
}
function spawn(protectedSpawn) {
  player = {
    x:checkpoint ? level.checkpoint : 46, y:floor-18, w:12, h:18,
    vx:0, vy:0, ground:true, coyote:6, dir:1, invincible:protectedSpawn ? 105 : 0,
  };
  camera = cameraTarget();
  jumpBuffer = 0;
}
function cameraTarget() {
  return Math.max(0, Math.min(level.length-canvas.width, player.x-canvas.width*.34));
}
function syncHUD() {
  $("seeds").textContent = String(total).padStart(2,"0");
  $("hearts").textContent = hearts;
}
function showOverlay(next, title, detail, action) {
  state = next;
  clearControls();
  $("overlay-title").textContent = title;
  $("overlay-copy").textContent = detail;
  $("action-label").textContent = action;
  $("overlay").hidden = false;
  $("pause").disabled = next !== "paused";
  $("pause").setAttribute("aria-label", next === "paused" ? "Resume game" : "Pause game");
  if (next !== "title") $("action").focus({ preventScroll:true });
}
function play() {
  if (state === "title" || state === "dead" || state === "won") {
    hearts = 3;
    total = 0;
    stage = 0;
    buildTrail();
  } else if (state === "between") {
    stage++;
    hearts = 3;
    buildTrail();
  }
  clearControls();
  document.activeElement?.blur();
  state = "playing";
  $("overlay").hidden = true;
  $("pause").disabled = false;
  $("pause").setAttribute("aria-label", "Pause game");
  $("announcement").textContent = level.name;
  beep([440,588,740], .07);
}
function pause() {
  if (state === "playing") showOverlay("paused", "Taking a breather", level.name, "RESUME");
  else if (state === "paused") play();
}
function setSound() {
  soundOn = !soundOn;
  $("sound").setAttribute("aria-pressed", String(soundOn));
  $("sound-label").textContent = soundOn ? "Sound on" : "Sound off";
  if (soundOn) beep([523,659], .075);
}
function beep(notes, duration = .075, type = "square") {
  if (!soundOn) return;
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    notes.forEach((pitch, i) => {
      const start = audioContext.currentTime + i * duration * .85;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.value = pitch;
      volume.gain.setValueAtTime(.045, start);
      volume.gain.exponentialRampToValueAtTime(.001, start + duration);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
    });
  } catch {
    // Playing without audio is supported.
  }
}
function held(control) {
  return [...pressed.values(), ...touching.values()].includes(control);
}
function clearControls() {
  pressed.clear();
  touching.clear();
  document.querySelectorAll(".held").forEach((button) => button.classList.remove("held"));
  jumpBuffer = 0;
}
const keys = new Map([
  ["ArrowLeft","left"], ["KeyA","left"], ["ArrowRight","right"], ["KeyD","right"],
  ["Space","jump"], ["ArrowUp","jump"], ["KeyW","jump"],
]);
window.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === "KeyP" || event.code === "Escape") {
    if (!event.repeat) pause();
    return;
  }
  const control = keys.get(event.code);
  if (!control || state !== "playing") return;
  if (event.target instanceof HTMLButtonElement && event.code === "Space") return;
  event.preventDefault();
  if (control === "jump" && !event.repeat) jumpBuffer = 8;
  pressed.set(event.code, control);
});
window.addEventListener("keyup", (event) => pressed.delete(event.code));
window.addEventListener("blur", () => {
  clearControls();
  if (state === "playing") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "playing") pause();
});
for (const button of document.querySelectorAll("[data-control]")) {
  const control = button.dataset.control;
  button.addEventListener("pointerdown", (event) => {
    if (state !== "playing" || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touching.set(event.pointerId, control);
    button.classList.add("held");
    if (control === "jump") jumpBuffer = 8;
  });
  const release = (event) => {
    touching.delete(event.pointerId);
    if (![...touching.values()].includes(control)) button.classList.remove("held");
  };
  for (const event of ["pointerup","pointercancel","lostpointercapture"]) button.addEventListener(event, release);
  button.addEventListener("contextmenu", (event) => event.preventDefault());
}
$("action").addEventListener("click", play);
$("pause").addEventListener("click", pause);
$("sound").addEventListener("click", () => {
  setSound();
  if (state === "playing") $("sound").blur();
});

const overlaps = (x, y, w, h, a, b, c, d) => x < a+c && x+w > a && y < b+d && y+h > b;
function burst(x, y, color, count = 7) {
  for (let i = 0; i < count; i++) {
    particles.push({ x,y,color, vx:(noise(time+i)-.5)*3.5, vy: -noise(time+i+80)*2.8, life:19+i });
  }
}
function hurt(fell = false) {
  if (player.invincible && !fell) return;
  hearts--;
  syncHUD();
  beep([260,180,95], .1, "triangle");
  if (!hearts) {
    showOverlay("dead", "End of the trail", `${total} sunseeds collected`, "TRY AGAIN");
    return;
  }
  burst(player.x+6, player.y+8, "#e88761", 12);
  spawn(true);
}
function update() {
  const direction = Number(held("right")) - Number(held("left"));
  if (direction) {
    player.dir = direction;
    player.vx += (direction * 2.68 - player.vx) * .23;
  } else {
    player.vx *= .69;
  }
  if (player.ground) player.coyote = 6;
  if (player.coyote > 0 && jumpBuffer > 0) {
    player.vy = -7.8;
    player.coyote = 0;
    player.ground = false;
    jumpBuffer = 0;
    burst(player.x+6, player.y+17, "#b4be7e", 4);
    beep([340,494], .045, "triangle");
  }
  if (jumpBuffer > 0) jumpBuffer--;
  if (player.coyote > 0) player.coyote--;
  if (!held("jump") && player.vy < -3.1) player.vy = -3.1;
  if (player.invincible > 0) player.invincible--;

  player.x = Math.max(2, Math.min(level.length-player.w, player.x+player.vx));
  for (const block of platforms) {
    if (!overlaps(player.x,player.y,player.w,player.h,block.x,block.y,block.w,block.h)) continue;
    if (player.vx > 0) player.x = block.x-player.w;
    if (player.vx < 0) player.x = block.x+block.w;
  }
  const oldFeet = player.y+player.h;
  player.vy = Math.min(9, player.vy+.34);
  player.y += player.vy;
  player.ground = false;
  for (const block of platforms) {
    if (!overlaps(player.x,player.y,player.w,player.h,block.x,block.y,block.w,block.h)) continue;
    if (player.vy >= 0) {
      player.y = block.y-player.h;
      player.ground = true;
    } else {
      player.y = block.y+block.h;
    }
    player.vy = 0;
  }
  if (player.y > height+20) {
    hurt(true);
    return;
  }

  for (const seed of seeds) {
    if (seed.taken || !overlaps(player.x,player.y,player.w,player.h,seed.x-5,seed.y-6,10,12)) continue;
    seed.taken = true;
    total++;
    syncHUD();
    burst(seed.x, seed.y, "#ffdb78", 5);
    beep([660,990], .045);
  }
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    enemy.x += enemy.dir * .65;
    if (enemy.x < enemy.left || enemy.x > enemy.right) enemy.dir *= -1;
    if (!overlaps(player.x,player.y,player.w,player.h,enemy.x,floor-11,15,11)) continue;
    if (oldFeet <= floor-7 && player.vy >= 0) {
      enemy.alive = false;
      player.vy = -5.1;
      burst(enemy.x+7, floor-6, "#ee9a79");
      beep([214,402], .06);
    } else if (!player.invincible) {
      hurt();
      return;
    }
  }
  for (const [x, w] of level.thorns) {
    if (!player.invincible && overlaps(player.x,player.y,player.w,player.h,x+2,floor-8,w-4,8)) {
      hurt();
      return;
    }
  }
  if (!checkpoint && player.x >= level.checkpoint) {
    checkpoint = true;
    $("announcement").textContent = "Checkpoint reached";
    burst(level.checkpoint, floor-27, "#d0ee85", 11);
    beep([392,523,659], .09, "triangle");
  }
  if (player.x+player.w >= level.gate && player.y+player.h > floor-33) {
    beep([392,523,659,784], .15, "triangle");
    if (stage === trails.length-1) showOverlay("won", "Delivery complete!", `${total} sunseeds brought home`, "PLAY AGAIN");
    else showOverlay("between", "Trail cleared!", `Next trail · ${trails[stage+1].name}`, "CONTINUE");
    return;
  }
  particles = particles.filter((p) => p.life-- > 0);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += .15;
  }
  camera += (cameraTarget()-camera)*.16;
}

function drawSky() {
  const width = canvas.width;
  const view = Math.floor(camera);
  const colors = level.palette;
  ctx.drawImage(scenery, 0, 0);
  const moonX = Math.floor(width * .78 - view * .045);
  const moonY = 58;
  for (let row = -35; row <= 35; row += 2) {
    const radius = Math.floor(Math.sqrt(36 ** 2 - row ** 2) / 2) * 2;
    rect(moonX-radius, moonY+row, radius*2, 2, colors[11]);
    if (row > 15) rect(moonX-radius, moonY+row, radius*2, 1, colors[8]);
  }
  ctx.globalAlpha = .5;
  for (let i = 0; i < 45; i++) {
    const x = Math.floor((noise(i+15)*700-view*.065+700)%700);
    const y = 12 + noise(i+237)*108;
    rect(x, y, i%9 === 0 ? 2 : 1, 1, colors[11]);
  }
  for (let i = 0; i < 8; i++) {
    const x = Math.floor((noise(i+51)*650-view*.12+650)%650)-40;
    const y = 30 + noise(i+470)*78;
    rect(x, y, 38+i*6, 2, colors[11]);
    rect(x+7, y-2, 19+i*4, 2, colors[11]);
    rect(x+19, y+2, 28+i*3, 1, colors[11]);
  }
  ctx.globalAlpha = 1;
  for (let layer = 0; layer < 4; layer++) {
    const parallax = .15 + layer*.137;
    const spacing = 22 + layer*7;
    const start = Math.floor(view*parallax/spacing)-2;
    const base = 132 + layer*19;
    const points = [[-90,height]];
    for (let index = start; index <= start + width/spacing + 5; index++) {
      const x = Math.floor(index*spacing-view*parallax);
      const y = Math.floor(base - noise(index + layer*53)*47 - Math.sin(index*.63+layer)*18);
      points.push([x,y],[x+5,y-3],[x+13,y-3]);
    }
    points.push([width+100,height]);
    polygon(points, colors[2+layer]);
    for (let index = start; index <= start + width/spacing + 5; index++) {
      const x = Math.floor(index*spacing-view*parallax);
      const y = Math.floor(base - noise(index + layer*53)*47 - Math.sin(index*.63+layer)*18);
      for (let j = 0; j < 2; j++) {
        const size = Math.floor(9+noise(index*7+j+layer*8)*(11+layer*5));
        const tx = x+j*13;
        const ty = y - size + 7;
        rect(tx-1, ty+8, 3, size, colors[2+layer]);
        polygon([[tx,ty],[tx+5,ty+size*.49],[tx+3,ty+size*.49],[tx+8,ty+size],[tx-8,ty+size],[tx-3,ty+size*.49],[tx-5,ty+size*.49]], colors[2+layer]);
      }
    }
  }
  const trunks = Math.floor(view*.62/152);
  for (let i = trunks-1; i <= trunks+width/152+2; i++) {
    const x = Math.floor(i*152-view*.62) + 9;
    const y = 17 + Math.floor(noise(i+86)*44);
    const dark = colors[6];
    rect(x, y+14, 9, 173-y, dark);
    rect(x+1, y+19, 2, 147-y, colors[5]);
    polygon([[x+2,119],[x-18,100],[x-20,89],[x-15,97],[x+4,109]],dark);
    polygon([[x+6,94],[x+22,76],[x+31,75],[x+23,82],[x+8,105]],dark);
    polygon([[x+2,164],[x-15,186],[x+26,186],[x+9,161]],dark);
    for (let j = 0; j < 7; j++) {
      const dx = j*13-45;
      const dy = Math.floor(noise(i*20+j+700)*19);
      rect(x+dx,y+dy,26,10,dark);
      rect(x+dx+4,y+dy-4,16,4,dark);
      rect(x+dx+7,y+dy-5,11,1,colors[5]);
      rect(x+dx-3,y+dy+4,30,7,dark);
    }
  }
}

function drawPlatform(block, view) {
  const [,,,,,,, light, grass, dirt, shade] = level.palette;
  const x = block.x-view;
  const { y, w, h } = block;
  rect(x, y, w, h, shade);
  rect(x+2, y+4, w-4, h-7, dirt);
  rect(x, y, w, 3, light);
  rect(x, y+3, w, 4, grass);
  for (let i = 2; i < w-4; i += 6) {
    const depth = Math.floor(noise(block.x+i)*7);
    rect(x+i, y+6, 4, depth, grass);
    if (i%4 === 0) rect(x+i, y+1, 3, 1, "#e4d690");
  }
  for (let i = 6; i < w-9; i += 11) {
    const py = y + 10 + Math.floor(noise(i+block.x+11)*(h-11));
    const px = x + i + Math.floor(noise(i+block.x+6)*5);
    rect(px, py, 4, 2, shade);
    if (block.ground && i%3 === 0) {
      rect(px+2, py+2, 6, 3, shade);
      rect(px, py-2, 5, 1, grass);
    }
  }
  if (!block.ground) {
    rect(x, y+h-3, w, 3, shade);
    return;
  }
  for (let i = 17; i < w-16; i += 18) {
    const n = noise(i+block.x);
    const px = x+i;
    if (n < .25) {
      rect(px, y-5, 2, 5, grass);
      rect(px+2, y-8, 2, 7, light);
      rect(px-2, y-6, 2, 2, light);
      rect(px+4, y-5, 3, 2, grass);
    } else if (n < .49) {
      rect(px+1, y-3, 2, 3, "#edd2a5");
      rect(px-1, y-6, 6, 3, "#d88461");
      rect(px, y-7, 4, 1, "#efa677");
    } else if (n < .7) {
      rect(px, y-3, 8, 3, grass);
      rect(px+2, y-5, 4, 2, light);
    }
  }
}

function drawSeed(x, y, spin) {
  const w = 3 + Math.floor(Math.abs(Math.sin(spin))*5);
  rect(x-w/2, y-2, w, 5, "#f4ac4e");
  rect(x-w/2+1, y-4, w-2, 9, "#ffcc5c");
  rect(x-1, y-3, 2, 4, "#fff2ac");
}
function drawCheckpoint(x) {
  rect(x-4, floor-2, 10, 2, "#343b2b");
  rect(x, floor-30, 2, 30, "#d6bb87");
  rect(x-1, floor-32, 4, 3, "#ffe7a1");
  const color = checkpoint ? "#c6e88a" : "#b59369";
  polygon([[x+2,floor-29],[x+17,floor-27],[x+13,floor-23],[x+17,floor-19],[x+2,floor-20]], color);
}
function drawGate(x) {
  const y = floor;
  rect(x-13, y-32, 31, 32, "#25283b");
  rect(x-9, y-40, 23, 9, "#25283b");
  rect(x-4, y-44, 13, 4, "#25283b");
  rect(x-12, y-31, 6, 31, "#8c876b");
  rect(x+12, y-31, 6, 31, "#8c876b");
  rect(x-8, y-39, 22, 7, "#b8aa76");
  rect(x-4, y-43, 13, 4, "#d8bf85");
  rect(x-6, y-31, 18, 31, "#48685e");
  rect(x-4, y-33, 14, 33, "#74a080");
  rect(x-1, y-31, 9, 30, "#acc08b");
  rect(x+3, y-31, 2, 28, "#e1db9b");
  for (let i = 0; i < 3; i++) {
    rect(x-12, y-4-i*9, 5, 2, "#575b52");
    rect(x+13, y-4-i*9, 5, 2, "#575b52");
  }
  rect(x-17, y-2, 39, 2, "#c0ac74");
}
function drawCrawler(enemy, view) {
  const x = Math.floor(enemy.x-view);
  const y = floor-11;
  rect(x+2, y+2, 12, 8, "#503539");
  rect(x+4, y, 8, 8, "#ca725f");
  rect(x+2, y+3, 12, 5, "#c27461");
  rect(x, y+7, 15, 3, "#67424a");
  rect(x+5, y+1, 4, 2, "#efaa7b");
  const eye = enemy.dir < 0 ? x+3 : x+10;
  rect(eye, y+5, 2, 2, "#ffe8b3");
  rect(x+2+Math.floor(time/7)%2, y+10, 3, 1, "#b5775e");
  rect(x+10-Math.floor(time/7)%2, y+10, 3, 1, "#b5775e");
}
function drawPlayer(view) {
  if (player.invincible && player.invincible%10 < 4) return;
  const stride = player.ground && Math.abs(player.vx) > .5 ? Math.floor(time/6)%3 : 0;
  ctx.save();
  ctx.translate(Math.floor(player.x-view+6), Math.floor(player.y - (stride === 2 ? 1 : 0)));
  ctx.scale(player.dir, 1);
  courier.forEach((row, y) => {
    [...row].forEach((index, x) => {
      if (index === ".") return;
      const step = y > 15 && stride === 1 ? (x < 6 ? -1 : 1) : 0;
      rect(x-7+step, y, 1, 1, heroColors[index]);
    });
  });
  ctx.restore();
}
function render() {
  drawSky();
  const view = Math.floor(camera);
  for (const block of platforms) {
    if (block.x+block.w > view && block.x < view+canvas.width) drawPlatform(block, view);
  }
  const marker = level.checkpoint-view;
  if (marker > -20 && marker < canvas.width) drawCheckpoint(marker);
  const gate = level.gate-view;
  if (gate > -24 && gate < canvas.width+24) drawGate(gate);
  for (const [x,w] of level.thorns) {
    if (x+w < view || x > view+canvas.width) continue;
    for (let i = 0; i < w-3; i += 6) {
      const tip = x+i-view;
      polygon([[tip,floor],[tip+4,floor-9],[tip+7,floor]], "#4b3848");
      rect(tip+3, floor-6, 1, 3, "#e99e79");
    }
  }
  for (const seed of seeds) {
    if (!seed.taken && seed.x >= view-6 && seed.x < view+canvas.width+6) {
      drawSeed(seed.x-view, seed.y + Math.round(Math.sin(time*.07+seed.x*.1)), time*.055+seed.x*.15);
    }
  }
  for (const enemy of enemies) {
    if (enemy.alive && enemy.x > view-16 && enemy.x < view+canvas.width) drawCrawler(enemy, view);
  }
  for (let i = 0; i < 22; i++) {
    const x = (noise(i+551)*600-view*.74+2400)%600 + Math.sin(time*.015+i)*9;
    const y = 66 + noise(i+901)*125 + Math.sin(time*.024+i*7)*4;
    ctx.globalAlpha = .22 + Math.abs(Math.sin(time*.026+i))*.56;
    rect(x, y, i%6 === 0 ? 2 : 1, 1, "#ebdf9b");
  }
  ctx.globalAlpha = 1;
  for (const p of particles) rect(p.x-view, p.y, 2, 2, p.color);
  drawPlayer(view);
}

buildTrail();
let previousFrame = 0;
let accumulator = 0;
function frame(now) {
  accumulator += previousFrame ? Math.min(now-previousFrame, 80) : 0;
  previousFrame = now;
  while (accumulator >= 1000/60) {
    if (state !== "paused") time++;
    if (state === "playing") update();
    accumulator -= 1000/60;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
