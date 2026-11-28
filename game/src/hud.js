// The HUD and the screens: title, pause, caught and escaped.
// Everything is drawn on the canvas so the screenshots show the whole game.

import { PALETTE } from './art.js';

const W = 1280, H = 800;

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function centreText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function leftText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// In-play HUD: score, stage, corn, lives, alert. Lives are little turkeys.
export function drawHud(ctx, game) {
  panel(ctx, 0, 0, W, 64, 'rgba(36,20,8,0.92)');
  leftText(ctx, `SCORE ${game.score}`, 20, 32, 'bold 26px system-ui, sans-serif', '#ffd94d');
  centreText(ctx, game.stage.name, W / 2, 22, 'bold 22px system-ui, sans-serif', '#fff2d0');
  centreText(ctx, game.stage.sub, W / 2, 48, '15px system-ui, sans-serif', '#d8b98a');

  const cornTotal = game.stage.corn.length;
  const cornGot = game.stage.corn.filter((c) => c.taken).length;
  leftText(ctx, `🌽 ${cornGot}/${cornTotal}`, 880, 32, 'bold 24px system-ui, sans-serif', '#ffd94d');

  // Lives as turkey dots.
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(1060 + i * 30, 32, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < game.lives ? '#8a5a2b' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    if (i < game.lives) {
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.arc(1060 + i * 30 + 3, 26, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Alert meter: fills red while a chaser has eyes on the turkey.
  const alert = Math.max(game.farmer.alert, game.cook ? game.cook.alert : 0);
  if (alert > 0.05) {
    const label = game.farmer.state === 'chase' || (game.cook && game.cook.state === 'chase')
      ? 'SPOTTED — RUN!' : 'SUSPICIOUS…';
    centreText(ctx, label, W / 2, 96, 'bold 24px system-ui, sans-serif',
      game.farmer.state === 'chase' ? '#ff5a3c' : '#ffdf6b');
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(W / 2 - 110, 112, 220, 10);
    ctx.fillStyle = '#ff5a3c';
    ctx.fillRect(W / 2 - 110, 112, 220 * alert, 10);
  }

  if (game.message) {
    centreText(ctx, game.message, W / 2, 150, 'bold 26px system-ui, sans-serif', '#fff2d0');
  }
}

export function drawTitle(ctx, best) {
  // Warm autumn sky and a farmyard silhouette.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#f7b733');
  grad.addColorStop(0.6, '#e8862e');
  grad.addColorStop(1, '#8a3d12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Sun, low and fat, kept clear of the title text.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(1150, 96, 54, 0, Math.PI * 2); ctx.fill();
  // Fence line and pumpkins along the bottom.
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(0, 640, W, 14);
  for (let x = 40; x < W; x += 110) ctx.fillRect(x, 600, 14, 60);
  ctx.fillStyle = '#e8862e';
  for (const px of [120, 420, 900, 1150]) {
    ctx.beginPath(); ctx.ellipse(px, 700, 46, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5da24a';
    ctx.fillRect(px - 4, 660, 8, 14);
    ctx.fillStyle = '#e8862e';
  }

  centreText(ctx, 'GOBBLE OR BE GOBBLED', W / 2, 180, 'bold 74px system-ui, sans-serif', '#fff2d0');
  centreText(ctx, 'Farmyard to Freedom — a three-stage turkey escape', W / 2, 250,
    'bold 28px system-ui, sans-serif', '#ffe9a8');
  centreText(ctx, 'Thanksgiving is coming. The farmer is coming faster.', W / 2, 292,
    '22px system-ui, sans-serif', '#fff2d0');

  centreText(ctx, 'Flee the farmyard, slip through the barn, survive the kitchen.', W / 2, 360,
    '20px system-ui, sans-serif', '#fff2d0');
  centreText(ctx, 'Grab every corn cob to unlock the gate. Dodge the oven and the carving knives.', W / 2, 392,
    '20px system-ui, sans-serif', '#fff2d0');
  centreText(ctx, 'The farmer patrols, chases, searches — and corners you.', W / 2, 424,
    '20px system-ui, sans-serif', '#fff2d0');

  centreText(ctx, 'WASD / ARROWS move   •   CLICK to walk   •   SPACE dash   •   SHIFT sneak', W / 2, 500,
    'bold 22px system-ui, sans-serif', '#fff2d0');
  centreText(ctx, 'P pause    •    M mute    •    R restart', W / 2, 534,
    '20px system-ui, sans-serif', '#ffe9a8');

  centreText(ctx, '▶  PRESS ENTER OR CLICK TO PLAY  ◀', W / 2, 600,
    'bold 30px system-ui, sans-serif', '#ffd94d');
  if (best > 0) centreText(ctx, `Best escape: ${best}`, W / 2, 648, '20px system-ui, sans-serif', '#fff2d0');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,10,4,0.72)';
  ctx.fillRect(0, 0, W, H);
  centreText(ctx, 'PAUSED', W / 2, 360, 'bold 64px system-ui, sans-serif', '#fff2d0');
  centreText(ctx, 'P to keep running   •   R to start over', W / 2, 430, '24px system-ui, sans-serif', '#ffe9a8');
}

export function drawCaught(ctx, score, stageName) {
  ctx.fillStyle = 'rgba(40,8,4,0.88)';
  ctx.fillRect(0, 0, W, H);
  centreText(ctx, 'CAUGHT!', W / 2, 300, 'bold 84px system-ui, sans-serif', '#ff5a3c');
  centreText(ctx, `The farmer got you in ${stageName}. Sunday dinner it is…`, W / 2, 380,
    '26px system-ui, sans-serif', '#fff2d0');
  centreText(ctx, `Score: ${score}`, W / 2, 440, 'bold 32px system-ui, sans-serif', '#ffd94d');
  centreText(ctx, 'Press R or ENTER to try again', W / 2, 520, '24px system-ui, sans-serif', '#ffe9a8');
}

export function drawEscaped(ctx, score, timeSec) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2f6b1e');
  grad.addColorStop(1, '#12330c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  centreText(ctx, 'ESCAPED!', W / 2, 280, 'bold 84px system-ui, sans-serif', '#7ec850');
  centreText(ctx, 'Out of the kitchen, past the gate, into the wild —', W / 2, 360,
    '26px system-ui, sans-serif', '#fff2d0');
  centreText(ctx, 'the turkey lives to gobble another day.', W / 2, 398,
    '26px system-ui, sans-serif', '#fff2d0');
  centreText(ctx, `Score: ${score}    •    Escape time: ${timeSec}s`, W / 2, 460,
    'bold 30px system-ui, sans-serif', '#ffd94d');
  centreText(ctx, 'Press R or ENTER to run it again', W / 2, 530, '24px system-ui, sans-serif', '#ffe9a8');
}

// Toast text drawn over the game for a moment ("Stage clear!", "Close one!").
export function drawToast(ctx, toast) {
  if (!toast) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, toast.life));
  centreText(ctx, toast.text, W / 2, 200, 'bold 34px system-ui, sans-serif', '#ffd94d');
  ctx.restore();
}
