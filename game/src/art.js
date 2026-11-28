// All art is drawn in code with the canvas API: no image files, no
// network. One coherent autumn palette across farmyard, barn and kitchen.

// Autumn palette, shared by every stage and screen.
export const PALETTE = {
  field: '#e8a94f', fieldDark: '#d99a3e', grass: '#c9a24b',
  barnWood: '#8a5a2b', barnWoodDark: '#6f4520', hay: '#e6c65a', hayDark: '#c9a83c',
  kitchenFloor: '#c98f5f', kitchenTile: '#b57a4e', counter: '#7a4a26',
  ovenBody: '#4a4a52', ovenGlow: '#ff7b24', ovenHot: '#ffb347',
  fence: '#7c4a21', leaf: '#b3541e', leafDark: '#8a3d12',
  turkeyBrown: '#8a5a2b', turkeyDark: '#5f3d1c', turkeyWhite: '#f5e6c8',
  farmerShirt: '#3f6fb5', farmerOveralls: '#2f4d7a', farmerSkin: '#e8b98a',
  cookWhite: '#f2ede4', knifeSteel: '#d8dde2',
};

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The turkey: round brown body, fanned tail, red wattle, worried eye.
// dir is the facing angle; bob is the walk-cycle phase.
export function drawTurkey(ctx, x, y, dir, bob, invulnerable, sneaking) {
  ctx.save();
  ctx.translate(x, y);
  if (invulnerable && Math.floor(performance.now() / 120) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.rotate(dir + Math.PI / 2);
  const squash = sneaking ? 0.82 : 1;
  ctx.scale(1, squash);

  // Tail fan, three feathers.
  ctx.fillStyle = PALETTE.turkeyDark;
  for (const a of [-0.5, 0, 0.5]) {
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, -20, 7, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#c96a1e';
  ctx.beginPath(); ctx.ellipse(0, -18, 10, 7, 0, 0, Math.PI * 2); ctx.fill();

  // Body and wing.
  ctx.fillStyle = PALETTE.turkeyBrown;
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath(); ctx.ellipse(-9, 2, 6, 11, 0.4, 0, Math.PI * 2); ctx.fill();

  // Head, beak, wattle, eye.
  ctx.fillStyle = PALETTE.turkeyWhite;
  ctx.beginPath(); ctx.arc(0, -20, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8862e';
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(10, -19); ctx.lineTo(0, -16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.ellipse(2, -12, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(4, -22, 2, 0, Math.PI * 2); ctx.fill();

  // Little legs, mid-stride.
  ctx.strokeStyle = '#e8862e'; ctx.lineWidth = 3;
  const step = Math.sin(bob) * 5;
  ctx.beginPath(); ctx.moveTo(-5, 16); ctx.lineTo(-5 + step, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, 16); ctx.lineTo(5 - step, 24); ctx.stroke();
  ctx.restore();
}

// The farmer: straw hat, blue overalls, red shirt, lantern in hand.
// kind 'farmer' carries a lantern; kind 'cook' wears a white apron and
// carries the carving knife.
export function drawChaser(ctx, x, y, dir, kind, walkPhase, alerted) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir + Math.PI / 2);

  // Legs, mid-stride.
  ctx.strokeStyle = kind === 'cook' ? '#3a3a3a' : PALETTE.farmerOveralls;
  ctx.lineWidth = 6;
  const step = Math.sin(walkPhase) * 6;
  ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(-6 + step, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 12); ctx.lineTo(6 - step, 24); ctx.stroke();

  // Body: overalls or chef whites.
  ctx.fillStyle = kind === 'cook' ? PALETTE.cookWhite : PALETTE.farmerOveralls;
  roundRect(ctx, -13, -12, 26, 26, 8); ctx.fill();
  ctx.fillStyle = kind === 'cook' ? '#d8d2c4' : '#c0392b';
  ctx.fillRect(-13, -12, 26, 8); // shirt / apron top

  // Arms.
  ctx.strokeStyle = kind === 'cook' ? PALETTE.cookWhite : '#c0392b';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-18, 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(18, 10); ctx.stroke();

  // Head.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath(); ctx.arc(0, -20, 10, 0, Math.PI * 2); ctx.fill();
  // Straw hat or chef's toque.
  if (kind === 'cook') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -26, 10, Math.PI, 0); ctx.fill();
    ctx.fillRect(-10, -28, 20, 6);
  } else {
    ctx.fillStyle = '#e6c65a';
    ctx.beginPath(); ctx.ellipse(0, -26, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -28, 8, Math.PI, 0); ctx.fill();
  }
  // Eyes: angry when alerted.
  ctx.fillStyle = '#1a1a1a';
  if (alerted) {
    ctx.fillRect(-6, -22, 4, 2); ctx.fillRect(2, -22, 4, 2);
  } else {
    ctx.beginPath(); ctx.arc(-4, -21, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -21, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  // Moustache for the farmer.
  if (kind === 'farmer') {
    ctx.fillStyle = '#5f3d1c';
    ctx.fillRect(-6, -15, 12, 3);
  }

  // Lantern (farmer) or carving knife (cook) in the right hand.
  if (kind === 'farmer') {
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(14, 6, 8, 12);
    ctx.fillStyle = alerted ? '#ffdf6b' : '#ffd98a';
    ctx.fillRect(16, 8, 4, 8);
  } else {
    ctx.save();
    ctx.translate(18, 10); ctx.rotate(0.6);
    ctx.fillStyle = PALETTE.knifeSteel;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -4); ctx.lineTo(20, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-6, -2, 7, 4);
    ctx.restore();
  }
  ctx.restore();
}

// A hay bale: straw block with banding. Blocks movement and sight.
export function drawBale(ctx, bale) {
  ctx.fillStyle = PALETTE.hay;
  roundRect(ctx, bale.x, bale.y, bale.w, bale.h, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.hayDark; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bale.x + 6, bale.y + bale.h / 3);
  ctx.lineTo(bale.x + bale.w - 6, bale.y + bale.h / 3);
  ctx.moveTo(bale.x + 6, bale.y + (2 * bale.h) / 3);
  ctx.lineTo(bale.x + bale.w - 6, bale.y + (2 * bale.h) / 3);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(bale.x, bale.y + bale.h - 8, bale.w, 8);
}

// The oven: a brick body with a glowing mouth. Standing in the glow burns.
export function drawOven(ctx, oven, t) {
  const flicker = 0.75 + Math.sin(t * 9 + oven.x) * 0.25;
  ctx.fillStyle = PALETTE.ovenBody;
  roundRect(ctx, oven.x, oven.y, oven.w, oven.h, 8); ctx.fill();
  ctx.fillStyle = '#33333a';
  ctx.fillRect(oven.x + 6, oven.y + 6, oven.w - 12, 14);
  // Glowing mouth.
  ctx.save();
  ctx.globalAlpha = flicker;
  const grad = ctx.createRadialGradient(
    oven.x + oven.w / 2, oven.y + oven.h - 22, 4,
    oven.x + oven.w / 2, oven.y + oven.h - 22, 46);
  grad.addColorStop(0, PALETTE.ovenHot);
  grad.addColorStop(1, 'rgba(255,123,36,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(oven.x - 20, oven.y + oven.h - 68, oven.w + 40, 68);
  ctx.restore();
  ctx.fillStyle = PALETTE.ovenGlow;
  roundRect(ctx, oven.x + oven.w / 2 - 16, oven.y + oven.h - 26, 32, 22, 6); ctx.fill();
  ctx.fillStyle = '#7a2d12';
  ctx.fillRect(oven.x + oven.w / 2 - 16, oven.y + oven.h - 26, 32, 5);
  // Heat shimmer marks above the mouth.
  ctx.strokeStyle = `rgba(255,179,71,${0.5 * flicker})`;
  ctx.lineWidth = 2;
  for (const dx of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.moveTo(oven.x + oven.w / 2 + dx, oven.y + oven.h - 30);
    ctx.quadraticCurveTo(oven.x + oven.w / 2 + dx + 4, oven.y + oven.h - 44,
      oven.x + oven.w / 2 + dx, oven.y + oven.h - 56);
    ctx.stroke();
  }
}

// A sliding carving knife trap: a blade that sweeps back and forth.
export function drawKnifeTrap(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.angle);
  ctx.fillStyle = PALETTE.knifeSteel;
  ctx.beginPath();
  ctx.moveTo(-4, -16); ctx.lineTo(4, -16); ctx.lineTo(7, 6); ctx.lineTo(0, 14); ctx.lineTo(-7, 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  roundRect(ctx, -4, 10, 8, 12, 3); ctx.fill();
  ctx.restore();
  // Warning chevrons along its path.
  ctx.strokeStyle = 'rgba(192,57,43,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(knife.ax, knife.ay); ctx.lineTo(knife.bx, knife.by);
  ctx.stroke();
  ctx.setLineDash([]);
}

// A golden corn cob pickup, with a soft glow so it reads at a glance.
export function drawCorn(ctx, corn, t) {
  const bob = Math.sin(t * 3 + corn.x) * 3;
  ctx.save();
  ctx.translate(corn.x, corn.y + bob);
  ctx.globalAlpha = 0.25 + Math.sin(t * 4 + corn.y) * 0.1;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f2c230';
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 14, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9a41f'; ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-6 + i * 5, -10); ctx.lineTo(-6 + i * 5, 10);
    ctx.stroke();
  }
  ctx.fillStyle = '#5da24a';
  ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(-7, 20); ctx.lineTo(7, 20); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// The exit gate: a wooden doorway that swings open once all corn is in.
export function drawGate(ctx, gate, open) {
  ctx.fillStyle = PALETTE.barnWoodDark;
  ctx.fillRect(gate.x - 6, gate.y - 6, gate.w + 12, gate.h + 6);
  if (open) {
    ctx.fillStyle = '#7ec850';
    ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
    ctx.fillStyle = '#2f6b1e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM →', gate.x + gate.w / 2, gate.y + gate.h / 2 + 5);
  } else {
    ctx.fillStyle = PALETTE.barnWood;
    ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
    ctx.strokeStyle = PALETTE.barnWoodDark; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gate.x, gate.y); ctx.lineTo(gate.x + gate.w, gate.y + gate.h);
    ctx.moveTo(gate.x + gate.w, gate.y); ctx.lineTo(gate.x, gate.y + gate.h);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOCKED', gate.x + gate.w / 2, gate.y + gate.h / 2 + 5);
  }
}
