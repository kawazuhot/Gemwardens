
class TaskController {
  constructor(root, stage) {
    this.stage = stage;
    this.slot = root.querySelector("[data-task-slot]");
    this.current = null;
    this.effects = {};
    this.stoneCurse = null;
    this.stoneCurseTimer = 0;
  }

  next() {
    const task = taskDefinitions[pickOne(this.stage.taskPool)];
    const direction = pickOne(directions);
    this.current = { ...task, direction };
    this.render();
  }

  render() {
    this.slot.replaceChildren();
    this.slot.style.setProperty("--task-scale", this.effects.taskScale ?? 1);
    this.slot.style.setProperty("--task-drag-x", "0px");
    this.slot.style.setProperty("--task-drag-y", "0px");
    const aura = document.createElement("div");
    aura.className = "task-float-aura";
    const particles = document.createElement("div");
    particles.className = "task-float-particles";
    const task = document.createElement("div");
    task.className = `task-object ${this.current.visualType === "image" ? "image-task" : "css-stone-arrow"}`;
    task.style.setProperty("--task-rotate", `${directionAngles[this.current.direction]}deg`);
    task.setAttribute("aria-label", `${this.current.name} ${directionLabel(this.current.direction)}`);
    if (this.current.visualType === "image") {
      const image = document.createElement("img");
      image.src = this.current.image;
      image.alt = this.current.name;
      image.draggable = false;
      image.onerror = () => this.renderCssFallback(task);
      task.append(image);
    } else {
      task.innerHTML = "<span></span>";
    }
    this.slot.append(aura, particles, task);
    if (this.stoneCurse?.isActive) this.renderStoneCurseBlock();
  }

  renderCssFallback(task) {
    task.className = "task-object css-stone-arrow";
    task.replaceChildren();
    task.innerHTML = "<span></span>";
  }

  previewDrag(drag) {
    if (!this.current || this.isStoneCurseActive() || drag.phase !== "move") return;
    if (!this.isPointInInputArea(drag.startX, drag.startY)) {
      this.resetDrag();
      return;
    }
    if (drag.direction !== this.current.direction) {
      this.resetDrag();
      return;
    }
    const max = gameConfig.flickMinDistance;
    const distance = Math.min(max, Math.max(0, drag.distance));
    const vectors = {
      right: [distance, 0],
      left: [-distance, 0],
      down: [0, distance],
      up: [0, -distance],
    };
    const [x, y] = vectors[this.current.direction];
    this.slot.style.setProperty("--task-drag-x", `${x}px`);
    this.slot.style.setProperty("--task-drag-y", `${y}px`);
    this.slot.classList.add("is-dragging");
  }

  resetDrag() {
    this.slot.style.setProperty("--task-drag-x", "0px");
    this.slot.style.setProperty("--task-drag-y", "0px");
    this.slot.classList.remove("is-dragging");
  }

  isPointInInputArea(clientX, clientY) {
    if (clientX === undefined || clientY === undefined) return false;
    const rect = this.slot.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  }

  consumeSuccess() {
    if (this.isStoneCurseActive()) return;
    this.resetDrag();
    this.slot.classList.remove("task-success");
    void this.slot.offsetWidth;
    this.slot.classList.add("task-success");
    this.next();
  }

  playMultiHitShake() {
    this.slot.classList.remove("task-multi-hit-shake");
    void this.slot.offsetWidth;
    this.slot.classList.add("task-multi-hit-shake");
    window.setTimeout(() => this.slot.classList.remove("task-multi-hit-shake"), 260);
  }

  startStoneCurse(definition, callbacks = {}) {
    if (!this.current) this.next();
    window.clearTimeout(this.stoneCurseTimer);
    const requiredTaps = definition.requiredTaps ?? 6;
    this.stoneCurse = {
      definition,
      callbacks,
      currentTapCount: 0,
      remainingTaps: requiredTaps,
      maxTaps: requiredTaps,
      isActive: true,
      isBreaking: false,
    };
    this.renderStoneCurseBlock();
    this.stoneCurseTimer = window.setTimeout(() => this.clearStoneCurse("timeout"), (definition.duration ?? 5) * 1000);
  }

  isStoneCurseActive() {
    return Boolean(this.stoneCurse?.isActive);
  }

  handleStoneCurseTap() {
    if (!this.isStoneCurseActive() || this.stoneCurse.isBreaking) return false;
    this.stoneCurse.currentTapCount += 1;
    this.stoneCurse.remainingTaps = Math.max(0, this.stoneCurse.maxTaps - this.stoneCurse.currentTapCount);
    this.stoneCurse.callbacks?.onTap?.({
      currentTapCount: this.stoneCurse.currentTapCount,
      remainingTaps: this.stoneCurse.remainingTaps,
      maxTaps: this.stoneCurse.maxTaps,
    });
    const block = this.slot.querySelector("[data-stone-curse-block]");
    if (!block) return true;
    const previousStage = block.dataset.stageClass;
    const nextStage = this.getStoneCurseStageClass();
    block.dataset.stageClass = nextStage;
    const imageClass = block.querySelector(".stone-curse-image") ? " has-stone-curse-image" : "";
    block.className = `stone-curse-block ${nextStage}${imageClass}`;
    this.playStoneTapFeedback(block, previousStage !== nextStage);
    if (this.stoneCurse.remainingTaps <= 0) {
      this.breakStoneCurse(block);
    }
    return true;
  }

  renderStoneCurseBlock() {
    this.slot.classList.add("stone-curse-active");
    this.slot.querySelector("[data-stone-curse-block]")?.remove();
    const block = document.createElement("div");
    const stageClass = this.getStoneCurseStageClass();
    block.className = `stone-curse-block ${stageClass}`;
    block.dataset.stoneCurseBlock = "";
    block.dataset.stageClass = stageClass;
    const imagePath = this.stoneCurse?.definition?.image;
    if (imagePath) {
      block.classList.add("has-stone-curse-image");
      const image = document.createElement("img");
      image.className = "stone-curse-image";
      image.src = imagePath;
      image.alt = this.stoneCurse.definition.name;
      image.draggable = false;
      image.onerror = () => image.remove();
      block.append(image);
    }
    block.insertAdjacentHTML(
      "beforeend",
      `
        <div class="stone-curse-cracks"></div>
        <div class="stone-curse-dust"></div>
        <span>連打!</span>
      `,
    );
    this.slot.append(block);
  }

  getStoneCurseStageClass() {
    const definition = this.stoneCurse?.definition;
    const tapCount = this.stoneCurse?.currentTapCount ?? 0;
    const stages = definition?.crackStages ?? [];
    return stages.reduce((current, stage) => {
      if (tapCount >= stage.tapCount) return stage.className;
      return current;
    }, "stone-curse-stage-0");
  }

  playStoneTapFeedback(block, isStageChange) {
    block.classList.remove("stone-curse-hit", "stone-curse-crack-burst");
    void block.offsetWidth;
    block.classList.add(isStageChange ? "stone-curse-crack-burst" : "stone-curse-hit");
    this.spawnStoneCurseParticles(isStageChange ? 12 : 7);
  }

  spawnStoneCurseParticles(count) {
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement("b");
      particle.className = i % 3 === 0 ? "stone-curse-chip" : "stone-curse-particle";
      const angle = Math.random() * Math.PI * 2;
      const distance = 22 + Math.random() * 36;
      particle.style.setProperty("--curse-particle-x", `${50 + (Math.random() - 0.5) * 32}%`);
      particle.style.setProperty("--curse-particle-y", `${50 + (Math.random() - 0.5) * 28}%`);
      particle.style.setProperty("--curse-particle-dx", `${Math.cos(angle) * distance}px`);
      particle.style.setProperty("--curse-particle-dy", `${Math.sin(angle) * distance}px`);
      particle.style.setProperty("--curse-particle-rotation", `${Math.random() * 180}deg`);
      this.slot.append(particle);
      window.setTimeout(() => particle.remove(), 560);
    }
  }

  breakStoneCurse(block) {
    this.stoneCurse.isBreaking = true;
    block.classList.remove("stone-curse-hit", "stone-curse-crack-burst");
    void block.offsetWidth;
    block.classList.add("stone-curse-break");
    this.spawnStoneCurseParticles(22);
    window.setTimeout(() => this.clearStoneCurse("break"), 300);
  }

  clearStoneCurse(reason = "timeout") {
    if (!this.stoneCurse) return;
    window.clearTimeout(this.stoneCurseTimer);
    const callbacks = this.stoneCurse.callbacks;
    this.stoneCurse = null;
    this.slot.classList.remove("stone-curse-active");
    this.slot.querySelector("[data-stone-curse-block]")?.remove();
    callbacks?.onComplete?.(reason);
  }

  clearDisplay() {
    window.clearTimeout(this.stoneCurseTimer);
    this.stoneCurse = null;
    this.current = null;
    this.resetDrag();
    this.slot.className = "task-slot";
    this.slot.replaceChildren();
  }

  playGroundRumble(config = {}) {
    this.slot.style.setProperty("--rumble-jump-y", `${config.jumpY ?? -64}px`);
    this.slot.style.setProperty("--rumble-drop-y", `${config.firstDropY ?? 8}px`);
    this.slot.style.setProperty("--rumble-second-jump-y", `${config.secondJumpY ?? -18}px`);
    this.slot.style.setProperty("--rumble-duration", `${config.durationMs ?? 820}ms`);
    this.slot.classList.remove("task-ground-rumble");
    void this.slot.offsetWidth;
    this.slot.classList.add("task-ground-rumble");
    window.setTimeout(() => this.slot.classList.remove("task-ground-rumble"), config.durationMs ?? 820);
  }

  setEffect(type, value) {
    this.effects[type] = value;
    this.slot.style.setProperty("--task-scale", this.effects.taskScale ?? 1);
  }

  clearEffect(type) {
    delete this.effects[type];
    this.slot.style.setProperty("--task-scale", this.effects.taskScale ?? 1);
  }
}
