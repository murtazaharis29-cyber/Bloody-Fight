export class Input {
  constructor(canvas) {
    this.keys = new Set(); this.pointer = { x: 0, y: 0 }; this.down = false;
    window.addEventListener('keydown', e => { this.keys.add(e.key.toLowerCase()); if (['w','a','s','d','shift',' '].includes(e.key.toLowerCase())) e.preventDefault(); });
    window.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => { this.keys.clear(); this.down = false; });
    canvas.addEventListener('pointermove', e => { if (document.pointerLockElement === canvas) return; const r = canvas.getBoundingClientRect(); this.pointer.x = (e.clientX - r.left) * canvas.width / r.width; this.pointer.y = (e.clientY - r.top) * canvas.height / r.height; });
    canvas.addEventListener('pointerdown', e => { if (e.button === 0) { this.down = true; canvas.focus(); } });
    window.addEventListener('pointerup', e => { if (e.button === 0) this.down = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  has(key) { return this.keys.has(key); }
}
