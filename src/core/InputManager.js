
class InputManager {
  constructor(target, config) {
    this.target = target;
    this.config = config;
    this.handlers = new Set();
    this.dragHandlers = new Set();
    this.startPoint = null;
    this.gestureScale = 1;
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
  }

  start() {
    this.target.addEventListener("pointerdown", this.onPointerDown);
    this.target.addEventListener("pointermove", this.onPointerMove);
    this.target.addEventListener("pointerup", this.onPointerUp);
    this.target.addEventListener("pointercancel", (event) => {
      this.emitDrag("end", event);
      this.startPoint = null;
    });
  }

  subscribe(handler) {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  subscribeDrag(handler) {
    this.dragHandlers.add(handler);
    return () => this.dragHandlers.delete(handler);
  }

  cancelCurrentGesture() {
    this.startPoint = null;
  }

  isPointerActive() {
    return Boolean(this.startPoint);
  }

  onPointerDown(event) {
    if (event.target.closest?.("button")) {
      this.startPoint = null;
      return;
    }
    event.preventDefault();
    this.gestureScale = this.getTargetScale();
    this.target.setPointerCapture?.(event.pointerId);
    this.startPoint = {
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
      target: event.target,
    };
    this.emitDrag("start", event);
  }

  onPointerMove(event) {
    if (!this.startPoint) return;
    event.preventDefault();
    this.emitDrag("move", event);
  }

  onPointerUp(event) {
    if (!this.startPoint) return;
    event.preventDefault();
    const dx = event.clientX - this.startPoint.x;
    const dy = event.clientY - this.startPoint.y;
    const scale = this.gestureScale || 1;
    const gameDx = dx / scale;
    const gameDy = dy / scale;
    const gameDistance = Math.hypot(gameDx, gameDy);
    const duration = performance.now() - this.startPoint.time;
    const startTarget = this.startPoint.target;
    const startX = this.startPoint.x;
    const startY = this.startPoint.y;
    this.emitDrag("end", event);
    this.startPoint = null;
    if (gameDistance < this.config.flickMinDistance || duration > this.config.flickMaxDurationMs) return;
    const payload = {
      direction: directionFromDelta(gameDx, gameDy),
      dx: gameDx,
      dy: gameDy,
      distance: gameDistance,
      startTarget,
      endTarget: event.target,
      startX,
      startY,
      x: event.clientX,
      y: event.clientY,
    };
    this.handlers.forEach((handler) => handler(payload));
  }

  emitDrag(phase, event) {
    if (!this.startPoint) return;
    const dx = event.clientX - this.startPoint.x;
    const dy = event.clientY - this.startPoint.y;
    const scale = this.gestureScale || 1;
    const gameDx = dx / scale;
    const gameDy = dy / scale;
    const gameDistance = Math.hypot(gameDx, gameDy);
    const payload = {
      phase,
      dx: gameDx,
      dy: gameDy,
      distance: gameDistance,
      duration: performance.now() - this.startPoint.time,
      direction: gameDistance > 0 ? directionFromDelta(gameDx, gameDy) : null,
      startTarget: this.startPoint.target,
      currentTarget: event.target,
      startX: this.startPoint.x,
      startY: this.startPoint.y,
      x: event.clientX,
      y: event.clientY,
    };
    this.dragHandlers.forEach((handler) => handler(payload));
  }

  getTargetScale() {
    const rect = this.target.getBoundingClientRect();
    return rect.width / this.target.offsetWidth || 1;
  }
}
