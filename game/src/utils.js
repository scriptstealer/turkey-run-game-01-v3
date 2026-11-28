// Shared math helpers: seeded random, clamping and geometry tests.
// Everything here is pure and has no dependencies, so any file can use it.

// mulberry32: a tiny deterministic PRNG. ?seed=N on the page picks the run.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

export function lerp(a, b, t) { return a + (b - a) * t; }

// Shortest signed angle difference, in radians.
export function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Circle (x, y, r) against an axis-aligned rect {x, y, w, h}.
export function circleHitsRect(x, y, r, rect) {
  const nx = clamp(x, rect.x, rect.x + rect.w);
  const ny = clamp(y, rect.y, rect.y + rect.h);
  const dx = x - nx, dy = y - ny;
  return dx * dx + dy * dy < r * r;
}

export function pointInRect(x, y, rect, pad = 0) {
  return x >= rect.x - pad && x <= rect.x + rect.w + pad &&
         y >= rect.y - pad && y <= rect.y + rect.h + pad;
}

// Line-of-sight test: sample points along the segment and check each one
// against every sight-blocking rect. Sampling keeps this robust for the
// small, static rect lists the stages use.
export function lineOfSightBlocked(x0, y0, x1, y1, blockers) {
  const dx = x1 - x0, dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / 8));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x0 + dx * t, py = y0 + dy * t;
    for (const b of blockers) {
      if (pointInRect(px, py, b)) return true;
    }
  }
  return false;
}

// Move a circle along one axis and stop at the first blocking rect.
// Returns the new coordinate on that axis.
export function slideAxis(pos, other, r, delta, isX, blockers) {
  let next = pos + delta;
  for (const b of blockers) {
    const x = isX ? next : other;
    const y = isX ? other : next;
    if (circleHitsRect(x, y, r, b)) {
      if (isX) {
        next = delta > 0 ? b.x - r - 0.01 : b.x + b.w + r + 0.01;
      } else {
        next = delta > 0 ? b.y - r - 0.01 : b.y + b.h + r + 0.01;
      }
    }
  }
  return next;
}
