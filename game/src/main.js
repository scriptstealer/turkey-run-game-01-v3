// GOBBLE OR BE GOBBLED — Farmyard to Freedom.
// A top-down, three-stage turkey escape: outrun the farmer through the
// farmyard, the barn and the kitchen, grab the corn, dodge the oven and
// the carving knives, and reach the gate before Thanksgiving dinner.
//
// No files are loaded at run time: all art is drawn in code and all sound
// is synthesised with WebAudio, so the game plays with its folder hidden.
// Deterministic: ?seed=N fixes the run; ?shot=start|play|danger|end stages
// a scene for screenshots; ?autopilot=1 plays itself for proof runs.

import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { Turkey } from './turkey.js';
import { Chaser } from './farmer.js';
import { buildStage, stageBlockers, stageSightBlockers, STAGE_COUNT } from './stages.js';
import { updateKnives, turkeyHitHazard, turkeyAtGate, drawHazards } from './hazards.js';
import { drawBale, drawCorn, drawGate, drawTurkey, PALETTE } from './art.js';
import { drawHud, drawTitle, drawPaused, drawCaught, drawEscaped, drawToast } from './hud.js';
import { makeRng, clamp, pointInRect } from './utils.js';

const W = 1280, H = 800;

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const params = new URLSearchParams(location.search);
    this.seed = parseInt(params.get('seed') || '1', 10) || 1;
    this.rng = makeRng(this.seed);
    this.autopilot = params.get('autopilot') === '1';
    this.shot = params.get('shot') || '';
    this.debug = params.get('debug') === '1';
    this.debugTick = 0;
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.state = 'title'; // title | playing | paused | caught | escaped
    this.best = 0;
    this.score = 0;
    this.lives = 3;
    this.stageIndex = 0;
    this.stage = null;
    this.turkey = null;
    this.farmer = null;
    this.cook = null;
    this.stageTime = 0;
    this.totalTime = 0;
    this.time = 0;
    this.toast = null;
    this.shake = 0;
    this.nearMissGiven = false;
    this.result = null;
    this.stuckTimer = 0;
    this.lastPos = { x: 0, y: 0 };
    this.detour = null;
    this.detourTime = 0;
    this.loadStage(0);
    this.stageShot();
    if (this.autopilot) this.startGame();

    window.addEventListener('keydown', () => this.sound.unlock());
    canvas.addEventListener('pointerdown', () => this.sound.unlock());
    window.__game = this;
  }

  loadStage(index) {
    this.stageIndex = index;
    this.stage = buildStage(index, this.rng);
    this.turkey = new Turkey(this.stage.playerSpawn.x, this.stage.playerSpawn.y);
    this.farmer = new Chaser('farmer', this.stage.farmerDef);
    this.cook = this.stage.cookDef ? new Chaser('cook', this.stage.cookDef) : null;
    this.stageTime = 0;
    this.nearMissGiven = false;
    this.decor = this.makeDecor(index);
  }

  // Deterministic floor decoration per stage, from the seed.
  makeDecor(index) {
    const rng = makeRng(this.seed * 31 + index * 7 + 3);
    const dots = [];
    for (let i = 0; i < 46; i++) {
      dots.push({
        x: 30 + rng() * 1220, y: 90 + rng() * 680,
        r: 2 + rng() * 4,
        c: ['#c96a1e', '#7ec850', '#ffd94d', '#b3541e'][Math.floor(rng() * 4)],
      });
    }
    return dots;
  }

  startGame() {
    this.score = 0;
    this.lives = 3;
    this.totalTime = 0;
    this.result = null;
    this.loadStage(0);
    this.state = 'playing';
    this.toast = { text: 'RUN! Thanksgiving is coming!', life: 2 };
    this.sound.gobble();
  }

  // Stage a fixed scene for a screenshot (?shot=...).
  stageShot() {
    if (this.shot === 'play') {
      this.state = 'playing';
      this.score = 300;
      this.stage.corn[0].taken = true;
      this.stage.corn[1].taken = true;
      this.turkey.x = 620; this.turkey.y = 520;
      this.turkey.dir = -0.6;
      this.farmer.x = 760; this.farmer.y = 430;
      this.farmer.state = 'chase'; this.farmer.alert = 1;
      this.farmer.dir = Math.atan2(520 - 430, 620 - 760);
    } else if (this.shot === 'danger') {
      this.loadStage(2);
      this.state = 'playing';
      this.score = 1250;
      this.lives = 1;
      this.stage.corn[0].taken = true;
      this.stage.corn[1].taken = true;
      this.stage.corn[2].taken = true;
      this.turkey.x = 640; this.turkey.y = 560;
      this.farmer.x = 700; this.farmer.y = 470;
      this.farmer.state = 'chase'; this.farmer.alert = 1;
      this.cook.x = 560; this.cook.y = 480;
      this.cook.state = 'chase'; this.cook.alert = 1;
    } else if (this.shot === 'end') {
      this.state = 'escaped';
      this.score = 2140;
      this.totalTime = 187;
      this.finish('escaped');
    }
  }

  finish(outcome) {
    this.result = { outcome, score: this.score, stage: this.stageIndex + 1, timeSec: Math.round(this.totalTime) };
    window.__gameResult = this.result;
    const el = document.getElementById('result');
    if (el) el.textContent = JSON.stringify(this.result);
    if (outcome === 'escaped') this.sound.winFanfare();
    else this.sound.loseSting();
    this.best = Math.max(this.best, this.score);
  }

  hurt(cause) {
    if (this.turkey.invulnerable > 0 || this.state !== 'playing') return;
    this.lives -= 1;
    this.sound.hurtThud();
    this.shake = 0.4;
    this.toast = { text: cause === 'oven' ? 'BURNED! The oven bites!' : cause === 'knife' ? 'SLICED! Watch the knives!' : 'CAUGHT!', life: 1.6 };
    if (this.lives <= 0) {
      this.state = 'caught';
      this.finish('caught');
      return;
    }
    this.turkey.reset(this.stage.playerSpawn.x, this.stage.playerSpawn.y);
    this.farmer.reset();
    if (this.cook) this.cook.reset();
    this.input.clickTarget = null;
  }

  // Where the turkey wants to go this frame.
  desiredMove() {
    const keys = this.input.moveVector();
    if (keys.x !== 0 || keys.y !== 0) {
      this.input.clickTarget = null;
      return keys;
    }
    if (this.autopilot) return this.autopilotMove();
    const target = this.input.clickTarget;
    if (target) {
      const dx = target.x - this.turkey.x, dy = target.y - this.turkey.y;
      const d = Math.hypot(dx, dy);
      if (d < 10) { this.input.clickTarget = null; return { x: 0, y: 0 }; }
      return { x: dx / d, y: dy / d };
    }
    return { x: 0, y: 0 };
  }

  // The autopilot: grab corn, flee chasers, dash clear, reach the gate.
  // It steers by grid BFS so walls, bales and hot ovens are routed around
  // instead of pushed against.
  autopilotMove() {
    const t = this.turkey;
    const chasers = [this.farmer, this.cook].filter(Boolean);
    let threat = null, threatDist = 1e9;
    for (const c of chasers) {
      const d = Math.hypot(c.x - t.x, c.y - t.y);
      if (c.state === 'chase' && d < threatDist) { threat = c; threatDist = d; }
    }
    let goal;
    if (threat && threatDist < 260) {
      // Flee: a point away from the threat, clamped inside the yard.
      const ax = t.x - threat.x, ay = t.y - threat.y;
      const len = Math.hypot(ax, ay) || 1;
      goal = {
        x: clamp(t.x + (ax / len) * 350, 50, 1230),
        y: clamp(t.y + (ay / len) * 350, 110, 750),
      };
    } else {
      const remaining = this.stage.corn.filter((c) => !c.taken);
      goal = remaining.length
        ? remaining.reduce((a, b) => (Math.hypot(a.x - t.x, a.y - t.y) < Math.hypot(b.x - t.x, b.y - t.y) ? a : b))
        : { x: this.stage.gate.x + this.stage.gate.w / 2, y: this.stage.gate.y + this.stage.gate.h / 2 };
    }
    // Sidestep a knife that is sweeping close.
    for (const k of this.stage.knives) {
      if (Math.hypot(k.x - t.x, k.y - t.y) < 80) {
        const px = -(k.by - k.ay), py = k.bx - k.ax;
        const len = Math.hypot(px, py) || 1;
        return { x: px / len, y: py / len };
      }
    }
    return this.autopilotStep(goal);
  }

  // One BFS step toward the goal over a coarse grid of the playfield.
  autopilotStep(goal) {
    const t = this.turkey;
    this.pathTimer = (this.pathTimer || 0) - 0.016;
    const goalMoved = !this.pathGoal ||
      Math.hypot(goal.x - this.pathGoal.x, goal.y - this.pathGoal.y) > 40;
    if (!this.path || this.pathTimer <= 0 || goalMoved) {
      this.path = this.findPath(t.x, t.y, goal.x, goal.y);
      this.pathGoal = { ...goal };
      this.pathTimer = 0.5;
    }
    if (!this.path || this.path.length === 0) {
      const dx = goal.x - t.x, dy = goal.y - t.y;
      const d = Math.hypot(dx, dy) || 1;
      return { x: dx / d, y: dy / d };
    }
    const node = this.path[0];
    const dx = node.x - t.x, dy = node.y - t.y;
    if (Math.hypot(dx, dy) < 14) { this.path.shift(); return this.autopilotStep(goal); }
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }

  // Breadth-first search on a 32px grid. Blocked cells are the stage's
  // movement blockers (walls, bales, ovens, locked gate) grown by the
  // turkey's radius, plus the oven mouths grown wider still.
  findPath(x0, y0, x1, y1) {
    const CELL = 32, COLS = 40, ROWS = 23, TOP = 64;
    const blockers = stageBlockers(this.stage);
    const blocked = (cx, cy) => {
      const px = cx * CELL + CELL / 2, py = TOP + cy * CELL + CELL / 2;
      for (const b of blockers) {
        if (px >= b.x - 22 && px <= b.x + b.w + 22 && py >= b.y - 22 && py <= b.y + b.h + 22) return true;
      }
      for (const o of this.stage.ovens) {
        const mx = o.x + o.w / 2, my = o.y + o.h - 15;
        if (Math.hypot(px - mx, py - my) < 52) return true;
      }
      return false;
    };
    const toCell = (x, y) => ({
      x: clamp(Math.floor(x / CELL), 0, COLS - 1),
      y: clamp(Math.floor((y - TOP) / CELL), 0, ROWS - 1),
    });
    const start = toCell(x0, y0), end = toCell(x1, y1);
    const key = (c) => c.y * COLS + c.x;
    const prev = new Map();
    const seen = new Set([key(start)]);
    const queue = [start];
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (queue.length) {
      const cur = queue.shift();
      if (cur.x === end.x && cur.y === end.y) break;
      for (const [dx, dy] of DIRS) {
        const nx = cur.x + dx, ny = cur.y + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        if (dx !== 0 && dy !== 0) {
          if (blocked(cur.x + dx, cur.y) || blocked(cur.x, cur.y + dy)) continue;
        }
        if (blocked(nx, ny)) continue;
        const nk = key({ x: nx, y: ny });
        if (seen.has(nk)) continue;
        seen.add(nk);
        prev.set(nk, key(cur));
        queue.push({ x: nx, y: ny });
      }
    }
    // Walk back from the goal; if it is unreachable, use the closest cell.
    let endKey = key(end);
    if (!seen.has(endKey)) {
      let best = null, bestD = 1e9;
      for (const k of seen) {
        const cx = k % COLS, cy = Math.floor(k / COLS);
        const d = Math.hypot(cx - end.x, cy - end.y);
        if (d < bestD) { bestD = d; best = k; }
      }
      if (best === null) return null;
      endKey = best;
    }
    const cells = [];
    let k = endKey;
    while (k !== key(start)) {
      cells.unshift({ x: (k % COLS) * CELL + CELL / 2, y: TOP + Math.floor(k / COLS) * CELL + CELL / 2 });
      k = prev.get(k);
      if (k === undefined) break;
    }
    return cells;
  }

  autopilotDash() {
    const chasers = [this.farmer, this.cook].filter(Boolean);
    return chasers.some((c) => c.state === 'chase' && Math.hypot(c.x - this.turkey.x, c.y - this.turkey.y) < 200);
  }

  update(dt) {
    this.time += dt;
    // Debug hook: report live state into the DOM for headless proof runs.
    if (this.debug && this.turkey && ++this.debugTick % 30 === 0) {
      const el = document.getElementById('result');
      if (el) el.textContent = JSON.stringify({
        state: this.state, score: this.score, lives: this.lives,
        stage: this.stageIndex + 1,
        corn: this.stage.corn.filter((c) => c.taken).length + '/' + this.stage.corn.length,
        turkey: [Math.round(this.turkey.x), Math.round(this.turkey.y)],
        farmer: [Math.round(this.farmer.x), Math.round(this.farmer.y), this.farmer.state],
        gateOpen: this.stage.gate.open, t: Math.round(this.time),
      });
    }
    if (this.toast) {
      this.toast.life -= dt;
      if (this.toast.life <= 0) this.toast = null;
    }
    this.shake = Math.max(0, this.shake - dt);

    // Global keys.
    if (this.input.consume('m') || this.input.consume('M')) {
      const muted = this.sound.toggleMute();
      this.toast = { text: muted ? 'Sound off' : 'Sound on', life: 1 };
    }

    if (this.state === 'title') {
      if (this.input.consume('Enter') || this.input.consume('click')) this.startGame();
      this.input.clearPressed();
      return;
    }
    if (this.state === 'paused') {
      if (this.input.consume('p') || this.input.consume('P')) this.state = 'playing';
      if (this.input.consume('r') || this.input.consume('R') || this.input.consume('Enter')) this.startGame();
      this.input.clearPressed();
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      if (this.input.consume('r') || this.input.consume('R') || this.input.consume('Enter') || this.input.consume('click')) {
        this.startGame();
      }
      this.input.clearPressed();
      return;
    }

    // Playing.
    if (this.input.consume('p') || this.input.consume('P')) { this.state = 'paused'; this.input.clearPressed(); return; }
    if (this.input.consume('r') || this.input.consume('R')) { this.startGame(); this.input.clearPressed(); return; }
    this.input.clearPressed();

    this.stageTime += dt;
    this.totalTime += dt;
    const blockers = stageBlockers(this.stage);
    const sightBlockers = stageSightBlockers(this.stage);

    this.turkey.sneaking = this.input.sneaking;
    const move = this.desiredMove();
    const dash = this.input.down(' ') || this.autopilotDash();
    const moved = this.turkey.update(dt, move, dash, blockers);

    const onSpotted = () => { this.sound.alertSting(); };
    this.farmer.update(dt, this.turkey, blockers, sightBlockers, onSpotted);
    if (this.cook) this.cook.update(dt, this.turkey, blockers, sightBlockers, onSpotted);
    updateKnives(this.stage, dt);

    // Near miss: dashing past a chaser at arm's length earns a bonus.
    if (this.turkey.dashing && !this.nearMissGiven) {
      const chasers = [this.farmer, this.cook].filter(Boolean);
      if (chasers.some((c) => Math.hypot(c.x - this.turkey.x, c.y - this.turkey.y) < 75)) {
        this.nearMissGiven = true;
        this.score += 25;
        this.toast = { text: 'CLOSE ONE! +25', life: 1.2 };
        this.sound.chirp();
      }
    }
    if (!this.turkey.dashing) this.nearMissGiven = false;

    // Corn pickups.
    for (const c of this.stage.corn) {
      if (!c.taken && Math.hypot(c.x - this.turkey.x, c.y - this.turkey.y) < 30) {
        c.taken = true;
        this.score += 100;
        this.sound.chirp();
        if (this.stage.corn.every((cc) => cc.taken)) {
          this.stage.gate.open = true;
          this.toast = { text: 'GATE OPEN — RUN FOR IT!', life: 2 };
          this.sound.stageClear();
        }
      }
    }

    // Hazards and grabs.
    const hazard = turkeyHitHazard(this.turkey, this.stage);
    if (hazard) this.hurt(hazard);
    const chasers = [this.farmer, this.cook].filter(Boolean);
    if (this.state === 'playing' && chasers.some((c) => c.catches(this.turkey))) this.hurt('caught');

    // Reaching the open gate clears the stage.
    if (this.state === 'playing' && turkeyAtGate(this.turkey, this.stage)) {
      const bonus = 500 + Math.max(0, 300 - Math.floor(this.stageTime) * 5);
      this.score += bonus;
      if (this.stageIndex + 1 >= STAGE_COUNT) {
        this.state = 'escaped';
        this.finish('escaped');
      } else {
        this.toast = { text: `STAGE CLEAR! +${bonus}`, life: 2 };
        this.sound.stageClear();
        this.loadStage(this.stageIndex + 1);
      }
    }
  }

  drawFloor() {
    const ctx = this.ctx;
    ctx.fillStyle = this.stage.floor;
    ctx.fillRect(0, 64, W, H - 64);
    // Checker tiles so the ground reads at a glance.
    ctx.fillStyle = this.stage.floorAlt;
    const ts = 80;
    for (let y = 64; y < H; y += ts) {
      for (let x = 0; x < W; x += ts) {
        if (((x / ts) + (y / ts)) % 2 === 0) ctx.fillRect(x, y, ts, ts);
      }
    }
    // Scattered autumn dots.
    for (const d of this.decor) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = d.c;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawStage() {
    const ctx = this.ctx;
    this.drawFloor();
    drawGate(ctx, this.stage.gate, this.stage.gate.open);
    // Walls: wood with a dark cap.
    for (const w of this.stage.walls) {
      ctx.fillStyle = PALETTE.barnWoodDark;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = PALETTE.barnWood;
      ctx.fillRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);
    }
    for (const b of this.stage.bales) drawBale(ctx, b);
    drawHazards(ctx, this.stage, this.time);
    for (const c of this.stage.corn) if (!c.taken) drawCorn(ctx, c, this.time);
    this.farmer.draw(ctx);
    if (this.cook) this.cook.draw(ctx);
    this.turkey.draw(ctx);
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * this.shake, (Math.random() - 0.5) * 10 * this.shake);
    }
    if (this.state === 'title') {
      drawTitle(ctx, this.best);
    } else {
      this.drawStage();
      drawHud(ctx, this);
      drawToast(ctx, this.toast);
      if (this.state === 'paused') drawPaused(ctx);
      if (this.state === 'caught') drawCaught(ctx, this.score, this.stage.name);
      if (this.state === 'escaped') drawEscaped(ctx, this.score, Math.round(this.totalTime));
    }
    ctx.restore();
  }

  loop = (now) => {
    const dt = clamp((now - (this.lastNow || now)) / 1000, 0, 0.05);
    this.lastNow = now;
    this.update(dt);
    this.render();
    requestAnimationFrame(this.loop);
  };

  run() {
    requestAnimationFrame(this.loop);
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
game.run();
