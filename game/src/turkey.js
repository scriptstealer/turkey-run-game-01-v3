// The turkey: the player. Walks, sneaks, dashes, and gets caught.
// Movement is axis-separated so the bird slides along walls instead of
// sticking to them.

import { clamp, slideAxis } from './utils.js';
import { drawTurkey } from './art.js';

export const TURKEY_RADIUS = 18;
const WALK_SPEED = 205;
const SNEAK_SPEED = 115;
const DASH_SPEED = 540;
const DASH_TIME = 0.16;
const DASH_COOLDOWN = 1.1;

export class Turkey {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.dir = -Math.PI / 2; // facing up, toward the gate
    this.walkPhase = 0;
    this.sneaking = false;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.dashDir = { x: 0, y: -1 };
    this.invulnerable = 0;
    this.dashing = false;
  }

  reset(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.dir = -Math.PI / 2;
    this.dashTime = 0; this.dashCooldown = 0;
    this.invulnerable = 2; // brief grace after a scare
    this.dashing = false;
  }

  // move: normalised {x, y} from keys or click-to-move; dash: dash pressed.
  update(dt, move, dash, blockers) {
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);

    if (dash && this.dashCooldown <= 0 && (move.x !== 0 || move.y !== 0)) {
      this.dashTime = DASH_TIME;
      this.dashCooldown = DASH_COOLDOWN;
      this.dashDir = { ...move };
      this.dashing = true;
    }

    let speed = this.sneaking ? SNEAK_SPEED : WALK_SPEED;
    let mx = move.x, my = move.y;
    if (this.dashTime > 0) {
      this.dashTime -= dt;
      speed = DASH_SPEED;
      mx = this.dashDir.x; my = this.dashDir.y;
      if (this.dashTime <= 0) this.dashing = false;
    }

    this.vx = mx * speed;
    this.vy = my * speed;
    if (mx !== 0 || my !== 0) this.dir = Math.atan2(my, mx);

    const nx = slideAxis(this.x, this.y, TURKEY_RADIUS, this.vx * dt, true, blockers);
    const ny = slideAxis(this.y, nx, TURKEY_RADIUS, this.vy * dt, false, blockers);
    const moved = Math.hypot(nx - this.x, ny - this.y);
    this.x = clamp(nx, 16 + TURKEY_RADIUS, 1264 - TURKEY_RADIUS);
    this.y = clamp(ny, 80 + TURKEY_RADIUS, 784 - TURKEY_RADIUS);
    if (moved > 0.5) this.walkPhase += dt * (this.dashing ? 26 : 12);
    return moved;
  }

  draw(ctx) {
    drawTurkey(ctx, this.x, this.y, this.dir, this.walkPhase, this.invulnerable > 0, this.sneaking);
    // Dash cooldown pip under the bird, only while recharging.
    if (this.dashCooldown > 0 && this.dashTime <= 0) {
      const w = 30, frac = 1 - this.dashCooldown / DASH_COOLDOWN;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(this.x - w / 2, this.y + 30, w, 4);
      ctx.fillStyle = '#7ec850';
      ctx.fillRect(this.x - w / 2, this.y + 30, w * frac, 4);
    }
  }
}
