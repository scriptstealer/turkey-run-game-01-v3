// The stage hazards: the glowing oven and the sliding carving knives.
// Both are drawn by art.js; this file moves the knives and answers the
// only question the game asks them: "did the turkey just get hurt?"

import { circleHitsRect, pointInRect } from './utils.js';
import { drawKnifeTrap, drawOven } from './art.js';

// Advance every knife along its path, ping-ponging at the ends.
export function updateKnives(stage, dt) {
  for (const k of stage.knives) {
    const total = Math.hypot(k.bx - k.ax, k.by - k.ay);
    if (total < 1) continue;
    k.t += (k.dir * k.speed * dt) / total;
    if (k.t >= 1) { k.t = 1; k.dir = -1; }
    if (k.t <= 0) { k.t = 0; k.dir = 1; }
    k.x = k.ax + (k.bx - k.ax) * k.t;
    k.y = k.ay + (k.by - k.ay) * k.t;
  }
}

// True when the turkey touches a hot oven mouth or a knife blade.
export function turkeyHitHazard(turkey, stage) {
  for (const o of stage.ovens) {
    // The danger zone is the glowing mouth at the oven's base.
    const mouth = { x: o.x + o.w / 2 - 26, y: o.y + o.h - 30, w: 52, h: 30 };
    if (circleHitsRect(turkey.x, turkey.y, 14, mouth)) return 'oven';
  }
  for (const k of stage.knives) {
    if (Math.hypot(turkey.x - k.x, turkey.y - k.y) < 26) return 'knife';
  }
  return null;
}

// True when the turkey stands on the open exit gate.
export function turkeyAtGate(turkey, stage) {
  return stage.gate.open && pointInRect(turkey.x, turkey.y, stage.gate, 4);
}

export function drawHazards(ctx, stage, t) {
  for (const o of stage.ovens) drawOven(ctx, o, t);
  for (const k of stage.knives) drawKnifeTrap(ctx, k);
}
