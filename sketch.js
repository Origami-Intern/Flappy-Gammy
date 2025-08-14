// Flappy Gami - p5.js
// Tuning constants: adjust these to tweak gameplay difficulty
// Suggested values are provided and used by default
const CANVAS_WIDTH = 720;
const CANVAS_HEIGHT = 1280;
const GRAVITY = 0.57; // px/frame^2
const FLAP_STRENGTH = 9.3; // upward impulse on flap (set as velocity)
const PIPE_SPEED = 3.0; // px/frame (slightly slower for more control)
const PIPE_GAP = 160; // px vertical opening between top and bottom pipes
const PIPE_WIDTH = 64; // px, reduced to better match bird scale at 720x1280
const SPAWN_INTERVAL_FRAMES = 180; // frames between new pipe pairs
const GROUND_HEIGHT = 210; // align with ground art band height
// Small visual alignment offset to extend pipes/collision into ground by a few pixels
const GROUND_FUDGE_PX = 15;
const COLLISION_FORGIVENESS_PX = 3; // shrink pipe collision rects by this margin
const MAX_FALL_SPEED = 8; // cap downward velocity for more control
const DAY_NIGHT_CYCLE_PIPES = 3; // legacy (unused)
const BG_TRANSITION_SPEED = 0.03; // fade speed per frame (0..1)
const BIOME_CHANGE_SCORE = 1e9; // keep background consistent (no biome switching)
// Parallax speed factors (multiplied by PIPE_SPEED per frame)
const PARALLAX_SKY_SPEED_FACTOR = 0.2;
const PARALLAX_MID_SPEED_FACTOR = 0.6;
const PARALLAX_GROUND_SPEED_FACTOR = 1.0;

// Bird fixed x position
const BIRD_X = 120;

// Assets (loaded in preload)
// Multiple bird options (3 choices)
let birdOptions = [
  { img: null, name: 'Bird 1', color: [255, 220, 0] },
  { img: null, name: 'Bird 2', color: [255, 120, 120] },
  { img: null, name: 'Bird 3', color: [120, 200, 255] },
];
let selectedBirdIndex = 0;
// Legacy single variable retained for compatibility; not used after multi-bird support
let birdImg = null;
// Wing animation images
let birdWingsUp = null;
let birdWingsDown = null;
let coinImg = null; // generic fallback
let backgroundImg = null; // generic fallback (single)
// Per-bird theme assets
let coinOptions = [null, null, null];
let backgroundOptions = [null, null, null]; // legacy single
// Parallax layer assets for biomes (arrays of images for each biome)
let biomeSkyImgs = [];
let biomeMidImgs = [];
let biomeGroundImgs = [];
// Start screen assets (to be reused for gameplay to keep proportions identical)
let startSkyImg = null;
let startMidImg = null;
let startGroundImg = null;
// Dedicated seamless PLAY assets (preferred when present)
let playSkyImg = null;
let playMidImg = null;
let playGroundImg = null;
// Custom pipe assets - multiple variations
let pipeBodyImgs = [null, null, null, null, null, null]; // 6 pipe body variations

// Game state
const STATE_START = 'START';
const STATE_PLAY = 'PLAY';
const STATE_GAMEOVER = 'GAMEOVER';
const STATE_SKINS = 'SKINS';
let gameState = STATE_START;

// Collections
let pipePairs = [];
let coins = [];

// Entities
let bird;

// Scoring
let score = 0;
let coinsCollected = 0;

// Spawn timer
let framesSinceSpawn = 0;

// Input cooldown for restart
let canAcceptRestartInput = false;
// Prevent double-processing pointer on touch devices (touchStarted + mousePressed)
let pointerConsumedThisFrame = false;

// START screen hover baseline
let startHoverBaseY = CANVAS_HEIGHT * 0.5;

// Leaderboard
let leaderboard = [];
let initialsInput = '';
const LEADERBOARD_MAX = 10;

// Explosions
let explosions = [];

// Biome state
let biomes = [];
let currentBiomeIndex = 0;
let biomeFromIndex = 0;
let biomeToIndex = 0;
let nextBiomeScore = BIOME_CHANGE_SCORE;
let bgTransitionActive = false;
let bgTransitionT = 0;
// Parallax offsets
let skyOffset = 0, midOffset = 0, groundOffset = 0;

// Pipe skins
const PIPE_SKINS = [
  { id: 'classic', name: 'Classic', unlockAt: 0, pipeIndex: 0 },
  { id: 'metal', name: 'Metal', unlockAt: 10, pipeIndex: 1 },
  { id: 'pink', name: 'Pink', unlockAt: 20, pipeIndex: 2 },
  { id: 'lava', name: 'Lava', unlockAt: 30, pipeIndex: 3 },
  { id: 'cake', name: 'Cake', unlockAt: 40, pipeIndex: 4 },
  { id: 'matrix', name: 'Matrix', unlockAt: 50, pipeIndex: 5 },
];
let selectedPipeSkinId = 'classic';
let unlockedSkins = { classic: true, metal: false, pink: false, lava: false, cake: false, matrix: false };
let skinsButtonRect = { x: 0, y: 0, w: 0, h: 0 };

function preload() {
  // Try multiple common filename variants to help with case/extension mismatches
  // Bird choice 1 (also supports generic bird.png)
  queueLoadAny([
    'assets/bird_up.png','assets/bird.png','assets/bird1.png','assets/Bird.png','assets/Bird1.png','assets/bird.PNG','assets/Bird.PNG',
    'assets/bird.webp','assets/bird1.webp','assets/bird.jpg','assets/bird1.jpg','assets/bird.jpeg','assets/bird1.jpeg'
  ], (img) => { if (!birdOptions[0].img) { birdOptions[0].img = img; birdImg = img; console.log('Loaded Bird 1'); } });
  // Bird choice 2
  queueLoadAny([
    'assets/bird2.png','assets/Bird2.png','assets/bird2.PNG','assets/Bird2.PNG',
    'assets/bird2.webp','assets/bird2.jpg','assets/bird2.jpeg'
  ], (img) => { if (!birdOptions[1].img) { birdOptions[1].img = img; console.log('Loaded Bird 2'); } });
  // Bird choice 3
  queueLoadAny([
    'assets/bird3.png','assets/Bird3.png','assets/bird3.PNG','assets/Bird3.PNG',
    'assets/bird3.webp','assets/bird3.jpg','assets/bird3.jpeg'
  ], (img) => { if (!birdOptions[2].img) { birdOptions[2].img = img; console.log('Loaded Bird 3'); } });

  // Wing animation images
  queueLoadAny(['assets/bird_up.png'], (img) => { birdWingsUp = img; console.log('Loaded bird wings up'); });
  queueLoadAny(['assets/bird_down.png'], (img) => { birdWingsDown = img; console.log('Loaded bird wings down'); });

  // Coins (generic + themed)
  queueLoadAny([
    'assets/coin.png', 'assets/Coin.png', 'assets/coin.PNG', 'assets/Coin.PNG',
    'assets/coin.webp', 'assets/coin.jpg', 'assets/coin.jpeg'
  ], (img) => { if (!coinImg) { coinImg = img; console.log('Loaded coin (generic)'); } });
  queueLoadAny([
    'assets/coin1.png','assets/Coin1.png','assets/coin1.webp','assets/coin1.jpg','assets/coin1.jpeg'
  ], (img) => { if (!coinOptions[0]) { coinOptions[0] = img; console.log('Loaded coin for Bird 1'); } });
  queueLoadAny([
    'assets/coin2.png','assets/Coin2.png','assets/coin2.webp','assets/coin2.jpg','assets/coin2.jpeg'
  ], (img) => { if (!coinOptions[1]) { coinOptions[1] = img; console.log('Loaded coin for Bird 2'); } });
  queueLoadAny([
    'assets/coin3.png','assets/Coin3.png','assets/coin3.webp','assets/coin3.jpg','assets/coin3.jpeg'
  ], (img) => { if (!coinOptions[2]) { coinOptions[2] = img; console.log('Loaded coin for Bird 3'); } });

  // Optional background
  // Parallax biomes: load up to several biome layers; supports numbered files biome1_sky.png etc.
  // We'll attempt to load biome1..biome5; only those found will be used
  for (let i = 1; i <= 5; i++) {
    ((index) => {
      queueLoadAny([`assets/biome${index}_sky.png`, `assets/biome${index}-sky.png`], (img) => { biomeSkyImgs[index - 1] = img; });
      queueLoadAny([`assets/biome${index}_mid.png`, `assets/biome${index}-mid.png`], (img) => { biomeMidImgs[index - 1] = img; });
      queueLoadAny([`assets/biome${index}_ground.png`, `assets/biome${index}-ground.png`], (img) => { biomeGroundImgs[index - 1] = img; });
    })(i);
  }

  // Preferred: use the same images as the start overlay for gameplay background
  queueLoadAny(['assets/start_sky.png'], (img) => { startSkyImg = img; });
  queueLoadAny(['assets/start_mid.png'], (img) => { startMidImg = img; });
  queueLoadAny(['assets/start_ground.png'], (img) => { startGroundImg = img; });
  // Seamless parallax images specifically for gameplay
  queueLoadAny(['assets/play_sky.png'], (img) => { playSkyImg = img; });
  queueLoadAny(['assets/play_mid.png'], (img) => { playMidImg = img; });
  queueLoadAny(['assets/play_ground.png'], (img) => { playGroundImg = img; });
  
  // Custom pipe assets - multiple variations
  queueLoadAny(['assets/pipe_body.png'], (img) => { pipeBodyImgs[0] = img; });
  queueLoadAny(['assets/pipe_body1.png'], (img) => { pipeBodyImgs[1] = img; });
  queueLoadAny(['assets/pipe_body2.png'], (img) => { pipeBodyImgs[2] = img; });
  queueLoadAny(['assets/pipe_body3.png'], (img) => { pipeBodyImgs[3] = img; });
  queueLoadAny(['assets/pipe_body4.png'], (img) => { pipeBodyImgs[4] = img; });
  queueLoadAny(['assets/pipe_body5.png'], (img) => { pipeBodyImgs[5] = img; });
}

function setup() {
  const cnv = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
  // Mount canvas inside fixed-size root so HTML overlays can align 1:1
  const root = document.getElementById('game-root') || document.body.querySelector('.container');
  cnv.parent(root);
  // Hook restart button
  const restartBtn = document.getElementById('go-restart');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      if (gameState === STATE_GAMEOVER) {
        resetGame();
      }
    });
  }
  // Show HUD by default on start
  const hud = document.getElementById('hud-overlay');
  if (hud) hud.classList.add('visible');
  textFont('Segoe UI, Roboto, Arial, Helvetica, sans-serif');
  textSize(24);
  textAlign(CENTER, CENTER);
  leaderboard = loadLeaderboard();
  loadPipeSkinProgress();
  // Initialize biomes for START screen as well
  biomes = buildAvailableBiomes();
  currentBiomeIndex = 0;
  biomeFromIndex = 0;
  biomeToIndex = 0;
  nextBiomeScore = BIOME_CHANGE_SCORE;
  bgTransitionActive = false;
  bgTransitionT = 0;
  resetGame();
  // Hide loading overlay once setup completes
  const loading = document.getElementById('loading-overlay');
  if (loading) loading.classList.add('hidden');
}

function resetGame() {
  bird = new Bird(BIRD_X, height * 0.5);
  pipePairs = [];
  coins = [];
  framesSinceSpawn = 0;
  score = 0;
  coinsCollected = 0;
  gameState = STATE_START;
  canAcceptRestartInput = false;
  explosions = [];
  const go = document.getElementById('gameover-overlay');
  if (go) go.classList.remove('visible');
  updateHudScore();
}

function startPlay() {
  if (gameState !== STATE_PLAY) {
    gameState = STATE_PLAY;
    // Initialize biomes list based on loaded assets; fall back to single background
    biomes = buildAvailableBiomes();
    currentBiomeIndex = 0;
    biomeFromIndex = 0;
    biomeToIndex = 0;
    nextBiomeScore = BIOME_CHANGE_SCORE;
    bgTransitionActive = false;
    bgTransitionT = 0;
  }
  // Hide gameover overlay if visible
  const go = document.getElementById('gameover-overlay');
  if (go) go.classList.remove('visible');
}

function gameOver() {
  gameState = STATE_GAMEOVER;
  // Delay acceptance to avoid immediate restart from the same keypress/tap
  setTimeout(() => { canAcceptRestartInput = true; }, 250);
  initialsInput = '';
  // Trigger explosion at bird position
  explosions.push(new Explosion(bird.x, bird.y, 42));
  // Update HTML gameover overlay with scores
  const go = document.getElementById('gameover-overlay');
  const scoreEl = document.getElementById('go-score');
  const bestEl = document.getElementById('go-best');
  if (go && scoreEl && bestEl) {
    updateGameOverScore(scoreEl, score);
    const best = getBestScoreFromLeaderboard();
    updateGameOverScore(bestEl, best || score);
    go.classList.add('visible');
  }
}

function draw() {
  // Reset per-frame pointer consumption flag
  pointerConsumedThisFrame = false;
  // Toggle start overlay based on state
  const startOverlay = document.getElementById('start-overlay');
  if (startOverlay) {
    // Fade instead of hard remove to keep images warm in memory
    const show = (gameState === STATE_START);
    startOverlay.classList.toggle('hidden', !show);
    // Hide overlay background layers during START so canvas background and bird selector are visible
    startOverlay.classList.toggle('no-bgs', gameState === STATE_START);
  }
  // Toggle HUD visibility (visible during START and PLAY)
  const hud = document.getElementById('hud-overlay');
  if (hud) hud.classList.toggle('visible', gameState !== STATE_SKINS);
  // Keep gameover overlay visible only in GAMEOVER state
  const go = document.getElementById('gameover-overlay');
  if (go && gameState !== STATE_GAMEOVER) go.classList.remove('visible');
  drawBackgroundWithCycle();

  // Ground
  noStroke();
  // Hide old procedural ground since the art includes ground
  // fill(222, 184, 135);
  // rect(0, height - GROUND_HEIGHT, width, GROUND_HEIGHT);
  // drawGroundTexture();

  switch (gameState) {
    case STATE_START:
      updateStart();
      break;
    case STATE_PLAY:
      updatePlay();
      break;
    case STATE_SKINS:
      updateSkinsMenu();
      break;
    case STATE_GAMEOVER:
      updateGameOver();
      break;
  }
}

function updateStart() {
  // Hovering bird animation around a baseline; no gravity while on START screen
  bird.velocityY = 0;
  bird.y = startHoverBaseY + 8 * Math.sin(frameCount * 0.1);
  drawPipesAndCoins();
  bird.draw();

  // Bird selection UI
  drawBirdSelection();

  // Skins button
  drawSkinsButton();
}

function updatePlay() {
  // Spawn pipes and a coin periodically
  framesSinceSpawn++;
  if (framesSinceSpawn >= SPAWN_INTERVAL_FRAMES) {
    framesSinceSpawn = 0;
    const groundTop = height - GROUND_HEIGHT;
    const minCenter = PIPE_GAP * 0.6;
    const maxCenter = groundTop - PIPE_GAP * 0.6;
    const centerY = random(minCenter, maxCenter);
    const pair = new PipePair(width + 20, centerY, PIPE_GAP, PIPE_WIDTH, PIPE_SPEED);
    pipePairs.push(pair);

    // Coin in/near the gap
    const coinY = centerY + random(-PIPE_GAP * 0.25, PIPE_GAP * 0.25);
    const coin = new Coin(width + 20 + PIPE_WIDTH + 40, coinY, PIPE_SPEED);
    coins.push(coin);
  }

  // Update bird physics
  bird.applyGravity();
  bird.updatePosition();

  // Collisions with top or the ground art band; extend a few px into the ground for visual flush
  if (bird.top() <= 0 || bird.bottom() >= height - GROUND_HEIGHT + GROUND_FUDGE_PX) {
    gameOver();
  }

  // Update pipes and check collisions and score
  for (let i = pipePairs.length - 1; i >= 0; i--) {
    const p = pipePairs[i];
    p.update();
    if (p.collidesWithBird(bird)) {
      gameOver();
    }
    // No score from passing pipes
    if (p.isOffscreen()) {
      pipePairs.splice(i, 1);
    }
  }

  // Update coins and check collection
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    c.update();
    if (c.overlapsBird(bird)) {
      coinsCollected += 1;
      score += 1; // SCORE increases only when collecting coins
      updateHudScore();
      coins.splice(i, 1);
      continue;
    }
    if (c.isOffscreen()) {
      coins.splice(i, 1);
    }
  }

  // Draw everything
  drawPipesAndCoins();
  // If an explosion is active, draw particles; else draw bird
  if (explosions.length > 0) {
    for (let i = explosions.length - 1; i >= 0; i--) {
      const ex = explosions[i];
      ex.update();
      ex.draw();
      if (ex.finished()) explosions.splice(i, 1);
    }
  } else {
    bird.draw();
  }

  // HUD
  drawHud();
}

function updateGameOver() {
  // Draw world frozen
  drawPipesAndCoins();
  // Draw explosion particles instead of bird
  for (let i = explosions.length - 1; i >= 0; i--) {
    const ex = explosions[i];
    ex.update();
    ex.draw();
    if (ex.finished()) explosions.splice(i, 1);
  }
  // No in-canvas HUD or text; HTML overlay handles GAME OVER UI
  const finalYield = score + coinsCollected;
  // Unlock skins based on this run's final yield
  maybeUnlockSkins(finalYield);
}

function drawPipesAndCoins() {
  // Draw pipes
  for (const p of pipePairs) {
    p.draw();
  }
  // Draw coins
  for (const c of coins) {
    c.draw();
  }
}

function drawHud() {
  // HUD now handled by HTML overlay
}

// Leaderboard helpers and UI
function calculateFinalYield() {
  return score + coinsCollected;
}

function loadLeaderboard() {
  try {
    const raw = localStorage.getItem('fg_leaderboard');
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {}
  return [];
}

function persistLeaderboard() {
  try {
    localStorage.setItem('fg_leaderboard', JSON.stringify(leaderboard));
  } catch (e) {}
}

function getBestScoreFromLeaderboard() {
  if (!Array.isArray(leaderboard) || leaderboard.length === 0) return 0;
  return leaderboard.reduce((max, row) => Math.max(max, row.score || 0), 0);
}

// HUD helpers: render numeric score using sprite sheet (0-9)
function updateHudScore() {
  const container = document.getElementById('score-digits');
  if (!container) return;
  container.innerHTML = '';
  const digits = String(score).split('');
  for (const d of digits) {
    const n = Number(d);
    if (Number.isFinite(n)) {
      const img = document.createElement('img');
      img.className = 'hud-digit';
      img.alt = d;
      img.src = `assets/digit_${n}.png`;
      container.appendChild(img);
    } else {
      const span = document.createElement('span');
      span.className = 'hud-digit fallback';
      span.textContent = d;
      container.appendChild(span);
    }
  }
}

function updateGameOverScore(el, score) {
  const digits = String(score).split('');
  el.innerHTML = '';
  for (const d of digits) {
    const n = Number(d);
    if (Number.isFinite(n)) {
      const img = document.createElement('img');
      img.className = 'hud-digit';
      img.alt = d;
      img.src = `assets/digit_${n}.png`;
      el.appendChild(img);
    } else {
      const span = document.createElement('span');
      span.className = 'hud-digit fallback';
      span.textContent = d;
      el.appendChild(span);
    }
  }
}

function saveCurrentRunToLeaderboard() {
  const entry = {
    initials: initialsInput,
    score: calculateFinalYield(),
    ts: Date.now()
  };
  leaderboard.push(entry);
  leaderboard.sort((a, b) => b.score - a.score || a.ts - b.ts);
  leaderboard = leaderboard.slice(0, LEADERBOARD_MAX);
  persistLeaderboard();
}

function drawInitialsInput(finalYield) {
  const yBase = height * 0.60;
  textSize(18);
  fill(255);
  text('Enter initials (3):', width / 2, yBase);
  const display = (initialsInput + '___').slice(0, 3);
  textSize(28);
  text(display, width / 2, yBase + 32);
  textSize(14);
  if (initialsInput.length === 3) {
    text('Press Space/Enter or Tap to save and restart', width / 2, yBase + 58);
  } else {
    text('Type A–Z/0–9 to enter initials', width / 2, yBase + 58);
  }
}

function drawLeaderboard() {
  const yStart = height * 0.72;
  textSize(16);
  fill(255);
  text('Top 10 Leaderboard', width / 2, yStart);
  textSize(14);
  const startY = yStart + 22;
  const rowH = 18;
  for (let i = 0; i < Math.min(leaderboard.length, LEADERBOARD_MAX); i++) {
    const row = leaderboard[i];
    const rank = i + 1;
    const line = `${rank}. ${row.initials}  —  ${row.score}`;
    text(line, width / 2, startY + i * rowH);
  }
}

// Input handling
function keyPressed() {
  if (key === ' ' || keyCode === 32) {
    if (gameState === STATE_START) {
      startPlay();
      bird.flap();
    } else if (gameState === STATE_PLAY) {
      bird.flap();
    } else if (gameState === STATE_GAMEOVER && canAcceptRestartInput) {
      if (initialsInput.length === 3) {
        saveCurrentRunToLeaderboard();
        resetGame();
      }
    } else if (gameState === STATE_SKINS) {
      // Space acts as back
      gameState = STATE_START;
    }
  }
  // Selection with arrows on START screen
  if (gameState === STATE_START) {
    if (keyCode === LEFT_ARROW) {
      selectedBirdIndex = (selectedBirdIndex + birdOptions.length - 1) % birdOptions.length;
    } else if (keyCode === RIGHT_ARROW) {
      selectedBirdIndex = (selectedBirdIndex + 1) % birdOptions.length;
    }
  }
  // Initials entry on GAMEOVER
  if (gameState === STATE_GAMEOVER && canAcceptRestartInput) {
    if (keyCode === BACKSPACE && initialsInput.length > 0) {
      initialsInput = initialsInput.slice(0, -1);
    } else if (keyCode === ENTER || keyCode === RETURN) {
      if (initialsInput.length === 3) {
        saveCurrentRunToLeaderboard();
        resetGame();
      }
    } else if (typeof key === 'string' && key.length === 1) {
      const ch = key.toUpperCase();
      if (/^[A-Z0-9]$/.test(ch) && initialsInput.length < 3) {
        initialsInput += ch;
      }
    }
  }
  
  // Debug shortcuts (only in development)
  if (key === 'u' || key === 'U') {
    unlockAllSkins();
  }
  if (key === 'p' || key === 'P') {
    cyclePipeSkin();
  }
}

function mousePressed() {
  if (pointerConsumedThisFrame) return;
  handlePointerInput();
  pointerConsumedThisFrame = true;
}

function touchStarted() {
  if (pointerConsumedThisFrame) return false;
  handlePointerInput();
  pointerConsumedThisFrame = true;
  // prevent default to reduce mobile delay
  return false;
}

function handlePointerInput() {
  if (gameState === STATE_START) {
    // If tapping on a selection icon, change selection instead of starting
    const sel = hitTestBirdSelection(mouseX, mouseY);
    if (sel !== -1) {
      selectedBirdIndex = sel;
      return;
    }
    // If tapping on skins button, open skins menu
    if (hitTestSkinsButton(mouseX, mouseY)) {
      gameState = STATE_SKINS;
      return;
    }
    startPlay();
    bird.flap();
  } else if (gameState === STATE_PLAY) {
    bird.flap();
  } else if (gameState === STATE_GAMEOVER && canAcceptRestartInput) {
    if (initialsInput.length === 3) {
      saveCurrentRunToLeaderboard();
      resetGame();
    }
  } else if (gameState === STATE_SKINS) {
    handleSkinsPointer(mouseX, mouseY);
  }
}

// Classes
class Bird {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.velocityY = 0;
    // Determine rendering size based on asset or default
    this.width = 54;
    this.height = 54;
    this.alive = true;
    // Wing animation state
    this.wingState = 0; // 0 = down, 1 = up
    this.wingTimer = 0;
    this.lastFlapTime = 0;
  }

  top() { return this.y - this.height / 2; }
  bottom() { return this.y + this.height / 2; }
  left() { return this.x - this.width / 2; }
  right() { return this.x + this.width / 2; }

  applyGravity() {
    this.velocityY += GRAVITY;
    // Clamp downward speed for more forgiveness
    if (this.velocityY > MAX_FALL_SPEED) this.velocityY = MAX_FALL_SPEED;
  }

  updatePosition() {
    this.y += this.velocityY;
  }

  limitTopCollision() {
    if (this.top() <= 0) {
      this.y = this.height / 2; // clamp
      this.velocityY = 0;
    }
  }

  flap() {
    // Set a consistent upward impulse each flap
    this.velocityY = -FLAP_STRENGTH;
    // Trigger wing up animation
    this.wingState = 1;
    this.wingTimer = 0;
    this.lastFlapTime = frameCount;
  }

  draw() {
    push();
    imageMode(CENTER);
    rectMode(CENTER);
    
    // Only Bird 1 (index 0) uses wing animation
    if (selectedBirdIndex === 0 && birdWingsUp && birdWingsDown) {
      // Update wing animation for Bird 1
      this.wingTimer++;
      if (this.wingState === 1 && this.wingTimer > 8) {
        // After flap, wings go back down
        this.wingState = 0;
        this.wingTimer = 0;
      } else if (this.wingState === 0 && this.wingTimer > 15) {
        // Continuous gentle wing movement when not flapping
        this.wingState = 1;
        this.wingTimer = 0;
      }
      
      // Use wing animation images for Bird 1
      const wingImg = this.wingState === 1 ? birdWingsUp : birdWingsDown;
      const targetH = 54; // tuned for 720x1280 scale
      const aspect = wingImg.width / wingImg.height;
      const targetW = targetH * aspect;
      this.width = targetW;
      this.height = targetH;
      image(wingImg, this.x, this.y, targetW, targetH);
    } else {
      // Bird 2 and 3 use their static images
      const selectedImg = getCurrentBirdImage();
      if (selectedImg) {
        const targetH = 54; // tuned for 720x1280 scale
        const aspect = selectedImg.width / selectedImg.height;
        const targetW = targetH * aspect;
        this.width = targetW;
        this.height = targetH;
        image(selectedImg, this.x, this.y, targetW, targetH);
      } else {
        // Fallback: simple ellipse
        const c = birdOptions[selectedBirdIndex].color;
        fill(c[0], c[1], c[2]);
        stroke(0);
        ellipse(this.x, this.y, this.width, this.height);
      }
    }
    pop();
  }
}

class PipePair {
  constructor(x, centerY, gap, pipeWidth, speed) {
    this.x = x;
    this.centerY = centerY;
    this.gap = gap;
    this.pipeWidth = pipeWidth;
    this.speed = speed;
    this.scored = false;
  }

  right() { return this.x + this.pipeWidth; }
  isOffscreen() { return this.right() < -10; }

  update() {
    this.x -= this.speed;
  }

  collidesWithBird(bird) {
    // Rectangles for top and bottom
    const topRect = {
      x: this.x,
      y: 0,
      w: this.pipeWidth,
      h: this.centerY - this.gap / 2
    };
    const bottomRect = {
      x: this.x,
      y: this.centerY + this.gap / 2,
      w: this.pipeWidth,
      h: (height - GROUND_HEIGHT) - (this.centerY + this.gap / 2)
    };
    // Apply small forgiveness by shrinking collision rects
    const tRect = shrinkRect(topRect, COLLISION_FORGIVENESS_PX);
    const bRect = shrinkRect(bottomRect, COLLISION_FORGIVENESS_PX);
    return rectOverlapBird(tRect, bird) || rectOverlapBird(bRect, bird);
  }

  draw() {
    // Pipes with custom assets or fallback to colored rectangles
    push();
    const skin = selectedPipeSkinId;
    const topH = this.centerY - this.gap / 2;
    const bottomY = this.centerY + this.gap / 2;
    const groundTop = height - GROUND_HEIGHT + GROUND_FUDGE_PX;
    const bottomH = Math.max(0, groundTop - bottomY);
    const col = getPipeSkinColors(skin);

    // Get the custom pipe asset for this skin
    const skinData = PIPE_SKINS.find(s => s.id === skin);
    const pipeIndex = skinData ? skinData.pipeIndex : 0;
    const customPipeImg = pipeBodyImgs[pipeIndex];
    


    // Use custom pipe assets if available
    if (customPipeImg) {
      // Draw pipe bodies using custom assets
      imageMode(CORNER);
      
      // Top pipe body - tile vertically to fill height
      const bodyW = customPipeImg.width;
      const bodyH = customPipeImg.height;
      for (let y = 0; y < topH; y += bodyH) {
        const drawH = Math.min(bodyH, topH - y);
        image(customPipeImg, this.x, y, this.pipeWidth, drawH, 0, 0, bodyW, drawH);
      }
      
      // Bottom pipe body - tile vertically to fill height
      for (let y = bottomY; y < groundTop; y += bodyH) {
        const drawH = Math.min(bodyH, groundTop - y);
        image(customPipeImg, this.x, y, this.pipeWidth, drawH, 0, 0, bodyW, drawH);
      }
      
    } else {
      // Fallback to colored rectangles
      // Bodies
      noStroke();
      fill(col.body[0], col.body[1], col.body[2]);
      rect(this.x, 0, this.pipeWidth, topH);
      rect(this.x, bottomY, this.pipeWidth, bottomH);

      // Stripes
      stroke(col.stripe[0], col.stripe[1], col.stripe[2]);
      strokeWeight(3);
      for (let sx = this.x + 8; sx < this.x + this.pipeWidth - 6; sx += 12) {
        line(sx, 0 + 4, sx, topH - 2);
        line(sx, bottomY + 2, sx, groundTop - 3);
      }

      // Outline
      noFill();
      stroke(0, 80);
      strokeWeight(2);
      rect(this.x, 0, this.pipeWidth, topH);
      rect(this.x, bottomY, this.pipeWidth, bottomH);
    }
    pop();
  }
}

class Coin {
  constructor(x, y, speed) {
    this.x = x;
    this.y = y;
    this.speed = speed;
    this.radius = 12; // ~24px diameter
  }

  isOffscreen() { return this.x + this.radius < -10; }

  update() {
    this.x -= this.speed;
  }

  overlapsBird(bird) {
    // Use circle-rect overlap against bird bounding box
    const rectObj = { x: bird.left(), y: bird.top(), w: bird.width, h: bird.height };
    return circleRectOverlap(this.x, this.y, this.radius, rectObj);
  }

  draw() {
    push();
    imageMode(CENTER);
    const themedCoin = getCurrentCoinImage();
    const renderImg = themedCoin || coinImg;
    if (renderImg) {
      const targetH = 24; // ~20–28 px
      const aspect = renderImg.width / renderImg.height;
      const targetW = targetH * aspect;
      image(renderImg, this.x, this.y, targetW, targetH);
      this.radius = Math.max(targetW, targetH) * 0.5 * 0.8; // slightly smaller for fairness
    } else {
      // Fallback: yellow coin
      noStroke();
      fill(255, 215, 0);
      ellipse(this.x, this.y, this.radius * 2, this.radius * 2);
      stroke(255, 230, 100);
      noFill();
      ellipse(this.x, this.y, this.radius * 1.6, this.radius * 1.6);
    }
    pop();
  }
}

// Collision helpers
function rectOverlapBird(rectObj, bird) {
  const bx = bird.left();
  const by = bird.top();
  const bw = bird.width;
  const bh = bird.height;
  return !(bx + bw < rectObj.x ||
           bx > rectObj.x + rectObj.w ||
           by + bh < rectObj.y ||
           by > rectObj.y + rectObj.h);
}

function circleRectOverlap(cx, cy, cr, rectObj) {
  // Find the closest point on the rect to the circle center
  const closestX = constrain(cx, rectObj.x, rectObj.x + rectObj.w);
  const closestY = constrain(cy, rectObj.y, rectObj.y + rectObj.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= cr * cr;
}

function shrinkRect(rectObj, margin) {
  const x = rectObj.x + margin;
  const y = rectObj.y + margin;
  const w = Math.max(0, rectObj.w - 2 * margin);
  const h = Math.max(0, rectObj.h - 2 * margin);
  return { x, y, w, h };
}

// Ground texture: simple grass edge + dirt speckles
function drawGroundTexture() {
  const yTop = height - GROUND_HEIGHT;
  push();
  // Grass strip
  fill(76, 175, 80);
  rect(0, yTop - 6, width, 8);
  // Grass blades
  stroke(56, 142, 60);
  strokeWeight(2);
  for (let x = 4; x < width; x += 12) {
    line(x, yTop - 6, x, yTop - 12 + ((x % 24) ? 0 : -3));
  }
  // Dirt speckles
  noStroke();
  fill(184, 134, 95);
  for (let x = 6; x < width; x += 16) {
    ellipse(x, yTop + 6, 3, 3);
  }
  for (let x = 14; x < width; x += 20) {
    ellipse(x, yTop + 14, 2.5, 2.5);
  }
  pop();
}

// Helper: queue multiple image loads; first successful one wins
function queueLoadAny(paths, onSuccess) {
  let settled = false;
  for (const p of paths) {
    loadImage(p, (img) => {
      if (settled) return;
      settled = true;
      try { onSuccess(img); } catch (e) { /* ignore */ }
      if (console && console.log) console.log('Loaded image:', p);
    }, (err) => {
      // Log once per candidate failure for debugging
      if (console && console.warn) console.warn('Failed to load image:', p);
    });
  }
}

// Bird selection helpers and UI
function getCurrentBirdImage() {
  return birdOptions[selectedBirdIndex] ? birdOptions[selectedBirdIndex].img : null;
}

function getCurrentCoinImage() {
  return coinOptions[selectedBirdIndex] || null;
}

function getCurrentBackgroundImage() {
  return backgroundOptions[selectedBirdIndex] || backgroundImg;
}

// Day/Night trigger removed in favor of biome transitions

// Match the start overlay proportions so gameplay background looks identical
const START_MID_HEIGHT = 520;   // px
const START_MID_BOTTOM = 160;   // px
const START_GROUND_HEIGHT = 210; // px

function drawBackgroundWithCycle() {
  // Select images for current biome(s)
  const current = getCurrentBiomeImages(currentBiomeIndex);
  const next = getCurrentBiomeImages(biomeToIndex);

  // Update transition
  if (bgTransitionActive) {
    bgTransitionT = min(1, bgTransitionT + BG_TRANSITION_SPEED);
    if (bgTransitionT >= 1) bgTransitionActive = false;
  }

  // Scroll offsets only during play; accumulate in continuous space
  if (gameState === STATE_PLAY) {
    skyOffset += PIPE_SPEED * PARALLAX_SKY_SPEED_FACTOR;
    midOffset += PIPE_SPEED * PARALLAX_MID_SPEED_FACTOR;
    groundOffset += PIPE_SPEED * PARALLAX_GROUND_SPEED_FACTOR;
  }

  // Helper to draw a layer segment with two tiles for seamless horizontal scrolling
  const drawLayerCover = (img, y, hSeg, offsetX) => {
    if (!img) return;
    const iw = img.width || width;
    const ih = img.height || height;
    const w = width;
    // Scale like CSS background-size: cover (preserve aspect ratio)
    const scale = Math.max(w / iw, hSeg / ih);
    const dw = Math.ceil(iw * scale);
    const dh = Math.ceil(ih * scale);
    const mod = ((offsetX % dw) + dw) % dw;
    const xStart = -mod - dw; // start one tile off-screen to the left
    const yDraw = Math.round(y + (hSeg - dh) / 2);
    // Clip to the segment bounds
    const ctx = drawingContext;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, w, hSeg);
    ctx.clip();
    for (let x = xStart; x < w + dw; x += dw) {
      image(img, Math.round(x), yDraw, dw, dh);
    }
    ctx.restore();
  };

  // Draw base (from) layers
  const fromT = bgTransitionActive ? (1 - bgTransitionT) : 1;
  const toT = bgTransitionActive ? bgTransitionT : 0;
  if (fromT > 0) {
    push();
    tint(255, 255 * fromT);
    // sky fills entire screen
    drawLayerCover(current.sky || current.fallback, 0, height, skyOffset);
    // mid and ground use the same vertical bounds as the start overlay
    const midY = height - (START_MID_BOTTOM + START_MID_HEIGHT);
    drawLayerCover(current.mid || current.fallback, midY, START_MID_HEIGHT, midOffset);
    const groundY = height - START_GROUND_HEIGHT;
    drawLayerCover(current.ground || current.fallback, groundY, START_GROUND_HEIGHT, groundOffset);
    pop();
  }
  if (toT > 0) {
    push();
    tint(255, 255 * toT);
    drawLayerCover(next.sky || next.fallback, 0, height, skyOffset);
    const midY2 = height - (START_MID_BOTTOM + START_MID_HEIGHT);
    drawLayerCover(next.mid || next.fallback, midY2, START_MID_HEIGHT, midOffset);
    const groundY2 = height - START_GROUND_HEIGHT;
    drawLayerCover(next.ground || next.fallback, groundY2, START_GROUND_HEIGHT, groundOffset);
    pop();
  }
}

// Legacy helpers no longer used; kept minimal for fallback logic

function buildAvailableBiomes() {
  // Prefer seamless gameplay assets when provided
  if (playSkyImg || playMidImg || playGroundImg) {
    return [{ sky: playSkyImg || startSkyImg, mid: playMidImg || startMidImg, ground: playGroundImg || startGroundImg }];
  }
  // Fallback to start assets to keep proportions identical
  if (startSkyImg || startMidImg || startGroundImg) {
    return [{ sky: startSkyImg, mid: startMidImg, ground: startGroundImg }];
  }
  const result = [];
  for (let i = 0; i < Math.max(biomeSkyImgs.length, biomeMidImgs.length, biomeGroundImgs.length); i++) {
    const sky = biomeSkyImgs[i] || null;
    const mid = biomeMidImgs[i] || null;
    const ground = biomeGroundImgs[i] || null;
    if (sky || mid || ground) {
      result.push({ sky, mid, ground });
    }
  }
  if (result.length === 0) {
    const fallback = getCurrentBackgroundImage();
    result.push({ sky: fallback, mid: fallback, ground: fallback, fallback });
  }
  return result;
}

function getCurrentBiomeImages(index) {
  const item = biomes[index] || {};
  return {
    sky: item.sky || null,
    mid: item.mid || null,
    ground: item.ground || null,
    fallback: getCurrentBackgroundImage()
  };
}

function triggerBiomeChange() {
  if (biomes.length <= 1) return;
  biomeFromIndex = currentBiomeIndex;
  currentBiomeIndex = (currentBiomeIndex + 1) % biomes.length;
  biomeToIndex = currentBiomeIndex;
  bgTransitionActive = true;
  bgTransitionT = 0;
}

// Explosion effect: radial particles with short lifetime
class Explosion {
  constructor(x, y, size) {
    this.x = x;
    this.y = y;
    this.particles = [];
    const num = 24;
    for (let i = 0; i < num; i++) {
      const angle = (i / num) * TWO_PI;
      const speed = random(2, 5);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed - random(0.5, 1.6);
      const life = random(20, 35);
      const colorChoice = birdOptions[selectedBirdIndex].color;
      this.particles.push({ x, y, vx, vy, life, maxLife: life, color: colorChoice, size: random(3, 6) });
    }
    this.gravity = 0.3;
  }
  update() {
    for (const p of this.particles) {
      p.vy += this.gravity * 0.5;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 1;
    }
    this.particles = this.particles.filter(p => p.life > 0);
  }
  draw() {
    noStroke();
    for (const p of this.particles) {
      const alpha = map(p.life, 0, p.maxLife, 0, 255);
      fill(p.color[0], p.color[1], p.color[2], alpha);
      ellipse(p.x, p.y, p.size, p.size);
    }
  }
  finished() { return this.particles.length === 0; }
}

function birdSelectionLayout() {
  const thumbW = 56;
  const thumbH = 56;
  const spacing = 18;
  const totalW = birdOptions.length * thumbW + (birdOptions.length - 1) * spacing;
  const startX = (width - totalW) / 2;
  const y = height * 0.62;
  const rects = [];
  for (let i = 0; i < birdOptions.length; i++) {
    const x = startX + i * (thumbW + spacing);
    rects.push({ x, y, w: thumbW, h: thumbH });
  }
  return rects;
}

function drawBirdSelection() {
  const rects = birdSelectionLayout();
  textSize(16);
  fill(255);
  text('Choose your bird', width / 2, height * 0.56);
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    // Card background
    noStroke();
    fill(255, 255, 255, 30);
    rect(r.x, r.y, r.w, r.h, 10);
    // Content
    const img = birdOptions[i].img;
    push();
    imageMode(CENTER);
    rectMode(CENTER);
    if (img) {
      const targetH = 40;
      const aspect = img.width / img.height;
      const targetW = targetH * aspect;
      image(img, r.x + r.w / 2, r.y + r.h / 2, targetW, targetH);
    } else {
      const c = birdOptions[i].color;
      fill(c[0], c[1], c[2]);
      stroke(0);
      ellipse(r.x + r.w / 2, r.y + r.h / 2, 40, 40);
    }
    pop();
    // Outline highlight
    noFill();
    stroke(i === selectedBirdIndex ? color(255, 255, 255) : color(255, 255, 255, 90));
    strokeWeight(i === selectedBirdIndex ? 3 : 1);
    rect(r.x, r.y, r.w, r.h, 10);
  }
  // Draw skins button below
  const btnW = 160, btnH = 36;
  const btnX = width / 2 - btnW / 2;
  const btnY = height * 0.72;
  skinsButtonRect = { x: btnX, y: btnY, w: btnW, h: btnH };
  noStroke();
  fill(255, 255, 255, 28);
  rect(btnX, btnY, btnW, btnH, 8);
  stroke(255, 180);
  noFill();
  rect(btnX, btnY, btnW, btnH, 8);
  noStroke();
  fill(255);
  textSize(16);
  text('Pipe Skins', width / 2, btnY + btnH / 2 + 1);
}

function hitTestBirdSelection(px, py) {
  const rects = birdSelectionLayout();
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
  }
  return -1;
}

function drawSkinsButton() {
  // Already drawn inside selection block; this is a placeholder for clarity
}

function hitTestSkinsButton(px, py) {
  const r = skinsButtonRect;
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

// Skins menu
function updateSkinsMenu() {
  // Background dim
  if (getCurrentBackgroundImage()) {
    image(getCurrentBackgroundImage(), 0, 0, width, height);
  } else {
    background(20);
  }
  fill(0, 0, 0, 140);
  rect(0, 0, width, height);

  // Title
  fill(255);
  textSize(26);
  text('Pipe Skins', width / 2, height * 0.18);
  textSize(14);
  text('fodl needed to unlock', width / 2, height * 0.22);

  // Grid of skins
  const cols = 2;
  const cardW = 200, cardH = 130;
  const gapX = 26, gapY = 24;
  const totalW = cols * cardW + (cols - 1) * gapX;
  let x0 = (width - totalW) / 2;
  let y0 = height * 0.30;
  let col = 0, row = 0;
  for (let i = 0; i < PIPE_SKINS.length; i++) {
    const skin = PIPE_SKINS[i];
    const x = x0 + col * (cardW + gapX);
    const y = y0 + row * (cardH + gapY);
    drawSkinCard(skin, x, y, cardW, cardH);
    col++;
    if (col >= cols) { col = 0; row++; }
  }

  // Back hint
  textSize(14);
  fill(255);
  text('Space to go back', width / 2, height * 0.88);
}

function drawSkinCard(skin, x, y, w, h) {
  const unlocked = !!unlockedSkins[skin.id];
  // Card background
  noStroke();
  fill(255, 255, 255, unlocked ? 36 : 18);
  rect(x, y, w, h, 10);
  stroke(unlocked ? 255 : 180);
  noFill();
  rect(x, y, w, h, 10);
  
  // Add blurred overlay for locked pipes
  if (!unlocked) {
    // Semi-transparent dark overlay
    fill(0, 0, 0, 120);
    rect(x, y, w, h, 10);
  }
  
  // Skin preview: draw a mini top and bottom pipe within the card bounds
  const previewGap = 42;
  const previewPipeW = 28;
  const centerX = x + w * 0.70;
  const centerY = y + h * 0.55;
  const topH = previewGap * 0.6;
  const bottomH = previewGap * 1.1;
  const col = getPipeSkinColors(skin.id);
  
  // Get custom pipe asset for this skin
  const customPipeImg = pipeBodyImgs[skin.pipeIndex];
  
  if (customPipeImg) {
    // Use custom pipe assets for preview
    imageMode(CORNER);
    
    // Top pipe body - tile vertically to fill height
    const bodyW = customPipeImg.width;
    const bodyH = customPipeImg.height;
    const topStartY = y + 10;
    const topEndY = centerY - previewGap / 2;
    for (let py = topStartY; py < topEndY; py += bodyH) {
      const drawH = Math.min(bodyH, topEndY - py);
      image(customPipeImg, centerX, py, previewPipeW, drawH, 0, 0, bodyW, drawH);
    }
    
    // Bottom pipe body - tile vertically to fill height
    const bottomStartY = centerY + previewGap / 2;
    const bottomEndY = y + h - 10;
    for (let py = bottomStartY; py < bottomEndY; py += bodyH) {
      const drawH = Math.min(bodyH, bottomEndY - py);
      image(customPipeImg, centerX, py, previewPipeW, drawH, 0, 0, bodyW, drawH);
    }
    

    
  } else {
    // Fallback to colored rectangles
    // Bodies
    noStroke();
    fill(col.body[0], col.body[1], col.body[2]);
    rect(centerX, y + 10, previewPipeW, centerY - previewGap / 2 - (y + 10));
    rect(centerX, centerY + previewGap / 2, previewPipeW, y + h - (centerY + previewGap / 2) - 10);
    // Stripes
    stroke(col.stripe[0], col.stripe[1], col.stripe[2]);
    strokeWeight(2);
    for (let sx = centerX + 4; sx < centerX + previewPipeW - 4; sx += 8) {
      line(sx, y + 12, sx, centerY - previewGap / 2 - 2);
      line(sx, centerY + previewGap / 2 + 2, sx, y + h - 12);
    }
  }
  
  // Title text
  noStroke();
  fill(255);
  textSize(16);
  textAlign(LEFT, TOP);
  text(skin.name, x + 10, y + 8);
  
  if (!unlocked) {
    // Large unlock number for locked pipes
    textAlign(CENTER, CENTER);
    textSize(32);
    fill(255, 255, 0); // Yellow color for unlock number
    text(skin.unlockAt.toString(), x + w/2, y + h/2);
    
    // Small "fodl" text below the number
    textSize(14);
    fill(255);
    text('fodl', x + w/2, y + h/2 + 25);
    
    // Lock icon
    textAlign(LEFT, TOP);
    drawLockIcon(x + 10, y + h - 24, 18);
  } else {
    textAlign(LEFT, TOP);
    textSize(12);
    text('Unlocked', x + 10, y + 28);
    // Select hint if not current
    if (selectedPipeSkinId !== skin.id) {
      text('Click to select', x + 10, y + h - 24);
    } else {
      text('Selected', x + 10, y + h - 24);
    }
  }
  textAlign(CENTER, CENTER);
}

function drawLockIcon(cx, cy, size) {
  push();
  rectMode(CENTER);
  stroke(255);
  noFill();
  const w = size, h = size * 0.7;
  rect(cx, cy, w, h, 4);
  arc(cx, cy - h * 0.4, w * 0.8, h * 0.9, PI, TWO_PI);
  pop();
}

function handleSkinsPointer(px, py) {
  // Hit test grid
  const cols = 2;
  const cardW = 200, cardH = 130;
  const gapX = 26, gapY = 24;
  const totalW = cols * cardW + (cols - 1) * gapX;
  let x0 = (width - totalW) / 2;
  let y0 = height * 0.30;
  let col = 0, row = 0;
  for (let i = 0; i < PIPE_SKINS.length; i++) {
    const x = x0 + col * (cardW + gapX);
    const y = y0 + row * (cardH + gapY);
    if (px >= x && px <= x + cardW && py >= y && py <= y + cardH) {
      const skin = PIPE_SKINS[i];
      if (unlockedSkins[skin.id]) { selectedPipeSkinId = skin.id; persistPipeSkinProgress(); }
      else {
        // feedback flash could be added; for now just ignore
      }
      return;
    }
    col++;
    if (col >= cols) { col = 0; row++; }
  }
}

function loadPipeSkinProgress() {
  try {
    const raw = localStorage.getItem('fg_pipe_skins');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        unlockedSkins = { ...unlockedSkins, ...parsed.unlockedSkins };
        selectedPipeSkinId = parsed.selectedPipeSkinId || selectedPipeSkinId;
      }
    }
  } catch (e) {}
}

function persistPipeSkinProgress() {
  try {
    const data = { unlockedSkins, selectedPipeSkinId };
    localStorage.setItem('fg_pipe_skins', JSON.stringify(data));
  } catch (e) {}
}

function maybeUnlockSkins(finalYield) {
  let changed = false;
  for (const skin of PIPE_SKINS) {
    if (skin.unlockAt && finalYield >= skin.unlockAt && !unlockedSkins[skin.id]) {
      unlockedSkins[skin.id] = true;
      changed = true;
    }
  }
  if (changed) persistPipeSkinProgress();
}

// Debug function to unlock all skins for testing
function unlockAllSkins() {
  for (const skin of PIPE_SKINS) {
    unlockedSkins[skin.id] = true;
  }
  persistPipeSkinProgress();
  console.log('All pipe skins unlocked for testing');
}

// Debug function to cycle through pipe skins
function cyclePipeSkin() {
  const currentIndex = PIPE_SKINS.findIndex(s => s.id === selectedPipeSkinId);
  const nextIndex = (currentIndex + 1) % PIPE_SKINS.length;
  selectedPipeSkinId = PIPE_SKINS[nextIndex].id;
  persistPipeSkinProgress();
  console.log(`Switched to pipe skin: ${selectedPipeSkinId}`);
}

// Pipe skin color helper used by both live pipes and card previews
function getPipeSkinColors(skinId) {
  const skins = {
    classic: { body: [34,139,34], stripe: [28,119,28], cap: [46,160,46] },
    metal: { body: [128,128,128], stripe: [96,96,96], cap: [160,160,160] },
    pink: { body: [255,182,193], stripe: [255,105,180], cap: [255,20,147] },
    lava: { body: [220, 60, 40], stripe: [255, 160, 60], cap: [120, 20, 10] },
    cake: { body: [255, 218, 185], stripe: [255, 192, 203], cap: [255, 240, 245] },
    matrix: { body: [0, 255, 0], stripe: [0, 200, 0], cap: [0, 150, 0] }
  };
  return skins[skinId] || skins.classic;
}


