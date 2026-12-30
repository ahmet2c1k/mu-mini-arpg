export class InputController {
  constructor(joystickEl, knobEl) {
    this.joystickEl = joystickEl;
    this.knobEl = knobEl;
    this.moveVec = { x: 0, y: 0 };
    this.activePointerId = null;
    this.keys = new Set();

    this.bindEvents();
  }

  bindEvents() {
    if (this.joystickEl) {
      this.joystickEl.addEventListener("pointerdown", (e) => {
        this.activePointerId = e.pointerId;
        this.joystickEl.setPointerCapture(e.pointerId);
        this.updateKnob(e);
      });

      this.joystickEl.addEventListener("pointermove", (e) => {
        if (e.pointerId !== this.activePointerId) return;
        this.updateKnob(e);
      });

      const release = (e) => {
        if (e.pointerId !== this.activePointerId) return;
        this.activePointerId = null;
        this.moveVec.x = 0;
        this.moveVec.y = 0;
        if (this.knobEl) {
          this.knobEl.style.transform = "translate(0px, 0px)";
        }
      };

      this.joystickEl.addEventListener("pointerup", release);
      this.joystickEl.addEventListener("pointercancel", release);
    }

    window.addEventListener("keydown", (e) => this.keys.add(e.key.toLowerCase()));
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
  }

  updateKnob(e) {
    const rect = this.joystickEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;

    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    if (this.knobEl) {
      this.knobEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }

    this.moveVec.x = dist > 6 ? dx / maxR : 0;
    this.moveVec.y = dist > 6 ? dy / maxR : 0;
  }

  getMovementVector() {
    let kx = 0;
    let ky = 0;
    if (this.keys.has("w") || this.keys.has("arrowup")) ky -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) ky += 1;
    if (this.keys.has("a") || this.keys.has("arrowleft")) kx -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) kx += 1;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      return { x: kx / len, y: ky / len };
    }
    return { ...this.moveVec };
  }
}
