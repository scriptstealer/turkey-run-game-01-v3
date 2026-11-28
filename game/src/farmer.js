// The chasers: the farmer (lantern) and the cook (carving knife).
// One AI drives both: patrol the waypoints, chase on sight, search the
// last place the turkey was seen, then go back to the patrol. While
// chasing it aims ahead of the turkey, so it cuts corners and corners prey.

import { angleDiff, clamp, lineOfSightBlocked, slideAxis } from './utils.js';
import { drawChaser } from './art.js';

const RADIUS = 20;

export class Chaser {
  constructor(kind, def) {
    this.kind = kind; // 'farmer' or 'cook'
    this.def = def;
    this.x = def.spawn.x; this.y = def.spawn.y;
    this.dir = Math.PI / 2;
    this.state = 'patrol'; // patrol | chase | search
    this.waypoint = 0;
    this.alert = 0; // 0..1, fills while the turkey is in sight
    this.loseSight = 0;
    this.lastSeen = { x: def.spawn.x, y: def.spawn.y };
    this.searchTime = 0;
    this.walkPhase = 0;
    this.cornerBoost = false;
  }

  reset() {
    this.x = this.def.spawn.x; this.y = this.def.spawn.y;
    this.state = 'patrol';
    this.waypoint = 0;
    this.alert = 0; this.loseSight = 0;
    this.searchTime = 0;
  }

  // Can this chaser see the turkey right now?
  seesTurkey(turkey, sightBlockers) {
    const dx = turkey.x - this.x, dy = turkey.y - this.y;
    const dist = Math.hypot(dx, dy);
    const range = this.def.vision * (turkey.sneaking ? 0.6 : 1);
    if (dist > range) return false;
    const ang = Math.atan2(dy, dx);
    if (Math.abs(angleDiff(this.dir, ang)) > this.def.visionAngle) return false;
    return !lineOfSightBlocked(this.x, this.y, turkey.x, turkey.y, sightBlockers);
  }

  update(dt, turkey, moveBlockers, sightBlockers, onSpotted) {
    const seen = this.seesTurkey(turkey, sightBlockers);
    if (seen) {
      this.lastSeen = { x: turkey.x, y: turkey.y };
      this.loseSight = 0;
      const wasCalm = this.alert < 1;
      this.alert = Math.min(1, this.alert + dt / 0.6);
      if (this.alert >= 1 && wasCalm && this.state !== 'chase') {
        this.state = 'chase';
        if (onSpotted) onSpotted(this);
      }
    } else {
      this.alert = Math.max(0, this.alert - dt / 1.2);
      if (this.state === 'chase') {
        this.loseSight += dt;
        if (this.loseSight > 2.5) { this.state = 'search'; this.searchTime = 0; }
      }
    }

    let tx = this.x, ty = this.y, speed = 0;
    if (this.state === 'patrol') {
      const wp = this.def.waypoints[this.waypoint];
      tx = wp.x; ty = wp.y; speed = this.def.patrolSpeed;
      if (Math.hypot(wp.x - this.x, wp.y - this.y) < 12) {
        this.waypoint = (this.waypoint + 1) % this.def.waypoints.length;
      }
    } else if (this.state === 'chase') {
      // Aim ahead of the turkey: cut it off instead of trailing it.
      tx = turkey.x + turkey.vx * 0.35;
      ty = turkey.y + turkey.vy * 0.35;
      speed = this.def.chaseSpeed;
      // Cornered prey is slower to slip away: speed up when the turkey
      // is pressed against walls on two sides.
      this.cornerBoost = this.turkeyCornered(turkey, moveBlockers);
      if (this.cornerBoost) speed += 18;
    } else { // search: walk to where the turkey was last seen, look around
      tx = this.lastSeen.x; ty = this.lastSeen.y; speed = this.def.patrolSpeed * 1.15;
      if (Math.hypot(tx - this.x, ty - this.y) < 16) {
        this.searchTime += dt;
        this.dir += dt * 1.8; // scan the room
        if (this.searchTime > 3) { this.state = 'patrol'; }
      }
    }

    const dx = tx - this.x, dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const nx = dx / dist, ny = dy / dist;
      this.dir = Math.atan2(ny, nx);
      const stepX = slideAxis(this.x, this.y, RADIUS, nx * speed * dt, true, moveBlockers);
      const stepY = slideAxis(this.y, stepX, RADIUS, ny * speed * dt, false, moveBlockers);
      this.x = clamp(stepX, 16 + RADIUS, 1264 - RADIUS);
      this.y = clamp(stepY, 80 + RADIUS, 784 - RADIUS);
      this.walkPhase += dt * 9;
    }
  }

  // Is the turkey hemmed in by walls on at least two sides?
  turkeyCornered(turkey, blockers) {
    let sides = 0;
    const probes = [
      { x: turkey.x - 46, y: turkey.y }, { x: turkey.x + 46, y: turkey.y },
      { x: turkey.x, y: turkey.y - 46 }, { x: turkey.x, y: turkey.y + 46 },
    ];
    for (const p of probes) {
      for (const b of blockers) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { sides++; break; }
      }
    }
    return sides >= 2;
  }

  // Caught when the chaser gets within grabbing distance.
  catches(turkey) {
    return Math.hypot(turkey.x - this.x, turkey.y - this.y) < 30;
  }

  draw(ctx) {
    // Vision cone, faint so the player can read the danger.
    const range = this.def.vision;
    const a0 = this.dir - this.def.visionAngle;
    const a1 = this.dir + this.def.visionAngle;
    ctx.save();
    ctx.globalAlpha = this.state === 'chase' ? 0.22 : 0.12;
    ctx.fillStyle = this.state === 'chase' ? '#ff5a3c' : '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.arc(this.x, this.y, range, a0, a1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    drawChaser(ctx, this.x, this.y, this.dir, this.kind, this.walkPhase, this.state === 'chase');
  }
}
