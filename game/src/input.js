// Keyboard and mouse, kept in one place so the game logic never touches
// DOM events directly. WASD/arrows move, E gathers, Space/click attacks,
// 1-4 craft, Q/F/G eat, P pause, M mute, Enter starts.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this._down = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.repeat) return;
      // Edge-triggered presses: a fast tap can land and lift between two
      // animation frames, so polling isDown() alone would miss it.
      this.pressedCodes.add(e.code);
      if (e.code === 'Enter') this.enterPressed = true;
      if (e.code === 'KeyP' || e.code === 'Escape') this.pausePressed = true;
      if (e.code === 'KeyM') this.mutePressed = true;
    };
    this._up = (e) => this.keys.delete(e.code);
    this._move = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    };
    this._md = (e) => {
      this._move(e);
      this.mouse.down = true;
      this.mouse.clicked = true;
    };
    this._mu = () => {
      this.mouse.down = false;
    };
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
    canvas.addEventListener('mousemove', this._move);
    canvas.addEventListener('mousedown', this._md);
    window.addEventListener('mouseup', this._mu);
    this.enterPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.pressedCodes = new Set();
  }

  isDown(code) {
    return this.keys.has(code);
  }

  // True once per physical press, even if the key lifts before the next frame.
  takePressed(code) {
    const v = this.pressedCodes.has(code);
    this.pressedCodes.delete(code);
    return v;
  }

  // Normalised movement vector from WASD / arrows.
  axis() {
    let x = 0;
    let y = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  takeEnter() {
    const v = this.enterPressed;
    this.enterPressed = false;
    return v;
  }
  takePause() {
    const v = this.pausePressed;
    this.pausePressed = false;
    return v;
  }
  takeMute() {
    const v = this.mutePressed;
    this.mutePressed = false;
    return v;
  }
  takeClick() {
    const v = this.mouse.clicked;
    this.mouse.clicked = false;
    return v;
  }
}
