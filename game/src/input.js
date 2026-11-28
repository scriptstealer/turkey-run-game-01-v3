// Keyboard and mouse input: WASD/arrows to move, SPACE to dash,
// SHIFT to sneak, click to walk somewhere, P pause, M mute, R restart.
// The canvas reports its own size so a click maps to game coordinates.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.clickTarget = null; // {x, y} in game coordinates, or null
    this.pressed = new Set(); // keys pressed since the last consume
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width);
      const y = (e.clientY - r.top) * (canvas.height / r.height);
      this.clickTarget = { x, y };
      this.pressed.add('click');
    });
    window.addEventListener('blur', () => { this.keys.clear(); });
  }

  // True once for each physical press, then cleared.
  consume(key) {
    if (this.pressed.has(key)) { this.pressed.delete(key); return true; }
    return false;
  }

  clearPressed() { this.pressed.clear(); }

  down(...names) { return names.some((n) => this.keys.has(n)); }

  // Movement vector from keys, normalised; {x, y} may be (0, 0).
  moveVector() {
    let x = 0, y = 0;
    if (this.down('a', 'ArrowLeft')) x -= 1;
    if (this.down('d', 'ArrowRight')) x += 1;
    if (this.down('w', 'ArrowUp')) y -= 1;
    if (this.down('s', 'ArrowDown')) y += 1;
    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    }
    return { x: 0, y: 0 };
  }

  get sneaking() { return this.down('Shift'); }
}
