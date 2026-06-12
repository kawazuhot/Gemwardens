
class TaskController {
  constructor(root, stage) {
    this.stage = stage;
    this.slot = root.querySelector("[data-task-slot]");
    this.current = null;
    this.effects = {};
    this.stoneCurse = null;
    this.stoneCurseTimer = 0;
    this.successTimer = 0;
    this.multiHitTimer = 0;
    this.rumbleTimer = 0;
    this.inputRect = null;
    this.createBaseElements();
  }

  createBaseElements() {
    this.auraElement = document.createElement("div");
    this.auraElement.className = "task-float-aura";
    this.particlesElement = document.createElement("div");
    this.particlesElement.className = "task-float-particles";
    this.taskElement = document.createElement("div");
    this.taskImage = document.createElement("img");
    this.taskImage.draggable = false;
    this.taskImage.onerror = () => this.renderCssFallback();
    this.taskSpan = document.createElement("span");
  }

  ensureBaseElements() {
    if (this.auraElement.parentElement !== this.slot) {
      this.slot.append(this.auraElement, this.particlesElement, this.taskElement);
    }
  }

  next() {
    const task = taskDefinitions[pickOne(this.stage.taskPool)];
    const direction = pickOne(directions);
    this.current = { ...task, direction };
    this.render();
  }

  render() {
    this.ensureBaseElements();
    this.slot.style.setProperty("--task-scale", this.effects.taskScale ?? 1);
    this.slot.style.setProperty("--task-drag-x", "0px");
    this.slot.style.setProperty("--task-drag-y", "0px");
    this.taskElement.className = `task-object ${this.current.visualType === "image" ? "image-task" : "css-stone-arrow"}`;
    this.taskElement.style.setProperty("--task-rotate", `${directionAngles[this.current.direction]}deg`);
    this.taskElement.setAttribute("aria-label", `${this.current.name} ${directionLabel(this.current.direction)}`);
    if (this.current.visualType === "image") {
      if (this.taskImage.src !== new URL(this.current.image, window.location.href).href) {
        this.taskImage.src = this.current.image;
      }
      this.taskImage.alt = this.current.name;
      if (this.taskImage.parentElement !== this.taskElement || this.taskElement.childElementCount !== 1) {
        this.taskElement.replaceChildren(this.taskImage);
      }
    } else {
      if (this.taskSpan.parentElement !== this.taskElement || this.taskElement.childElementCount !== 1) {
        this.taskElement.replaceChildren(this.taskSpan);
      }
    }
    if (this.stoneCurse?.isActive) this.renderStoneCurseBlock();
    this.updateInputRect();
  }

  renderCssFallback() {
    this.taskElement.className = "task-object css-stone-arrow";
    this.taskElement.replaceChildren(this.taskSpan);
    this.updateInputRect();
  }

  updateInputRect() {
    this.inputRect = this.slot.getBoundingClientRect();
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
    const rect = this.inputRect ?? this.slot.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  }

  consumeSuccess() {
    if (this.isStoneCurseActive()) return;
    this.resetDrag();
    window.clearTimeout(this.successTimer);
    this.slot.classList.remove("task-success");
    this.slot.classList.add("task-success");
    this.successTimer = window.setTimeout(() => this.slot.classList.remove("task-success"), 90);
    this.next();
  }

  playMultiHitShake() {
    window.clearTimeout(this.multiHitTimer);
    this.slot.classList.remove("task-multi-hit-shake");
    this.slot.classList.add("task-multi-hit-shake");
    this.multiHitTimer = window.setTimeout(() => this.slot.classList.remove("task-multi-hit-shake"), 220);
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
    window.clearTimeout(this.successTimer);
    window.clearTimeout(this.multiHitTimer);
    window.clearTimeout(this.rumbleTimer);
    this.stoneCurse = null;
    this.current = null;
    this.inputRect = null;
    this.resetDrag();
    this.slot.className = "task-slot";
    this.slot.replaceChildren();
  }

  playGroundRumble(config = {}) {
    this.slot.style.setProperty("--rumble-jump-y", `${config.jumpY ?? -64}px`);
    this.slot.style.setProperty("--rumble-drop-y", `${config.firstDropY ?? 8}px`);
    this.slot.style.setProperty("--rumble-second-jump-y", `${config.secondJumpY ?? -18}px`);
    this.slot.style.setProperty("--rumble-duration", `${config.durationMs ?? 820}ms`);
    window.clearTimeout(this.rumbleTimer);
    this.slot.classList.remove("task-ground-rumble");
    this.slot.classList.add("task-ground-rumble");
    this.rumbleTimer = window.setTimeout(() => this.slot.classList.remove("task-ground-rumble"), config.durationMs ?? 820);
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
