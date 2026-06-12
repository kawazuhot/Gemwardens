
class EnemyController {
  constructor(root, enemy, stage = null) {
    this.root = root;
    this.enemy = enemy;
    this.stage = stage;
    this.element = root.querySelector("[data-enemy]");
    this.status = root.querySelector("[data-battle-status]");
    this.currentGuardState = "attackable";
    this.isInterferenceActive = false;
    this.hitTimer = 0;
    this.hitPriority = 0;
    this.render();
  }

  render() {
    if (this.enemy.parts && this.enemy.layout) {
      this.renderParts();
      return;
    }
    const img = document.createElement("img");
    img.alt = this.enemy.name;
    this.element.append(img);
    setImageWithFallback(img, this.enemy.image, "enemy-fallback");
  }

  renderParts() {
    this.element.classList.add("enemy-parts-root");
    const root = this.enemy.layout.root;
    this.element.style.setProperty("--enemy-root-x", `${root.x}px`);
    this.element.style.setProperty("--enemy-root-y", `${root.y}px`);
    this.element.style.setProperty("--enemy-root-scale", root.scale);
    this.parts = {};
    ["body", "head", "leftarm", "rightarm", "guardEffect"].forEach((partName) => {
      const fileName = this.enemy.parts[partName];
      if (!fileName) return;
      const slot = document.createElement("div");
      slot.className = `enemy-part enemy-part-${partName}`;
      const image = document.createElement("img");
      image.className = "enemy-part-image";
      image.alt = `${this.enemy.name} ${partName}`;
      image.draggable = false;
      image.src = `${this.enemy.parts.basePath}${fileName}`;
      image.onerror = () => {
        console.warn(`Enemy part image not found: ${image.src}`);
        this.showFallback();
      };
      slot.append(image);
      this.element.append(slot);
      this.parts[partName] = { slot, image };
    });
    this.renderStageVisualEffects();
    this.renderStoneCurseEffects();
    this.renderTaskFloor();
    this.applyPose("idle");
    this.applyPartLayout("guardEffect", this.enemy.layout.guardEffect);
  }

  renderStoneCurseEffects() {
    const layouts = this.enemy.layout?.stoneCurseEffects;
    const fileName = this.enemy.parts?.guardEffect;
    if (!layouts?.length || !fileName) return;
    layouts.forEach((layout, index) => {
      const partName = `stoneCurseEffect${index}`;
      const slot = document.createElement("div");
      slot.className = `enemy-part enemy-part-stoneCurseEffect enemy-part-stoneCurseEffect-${index}`;
      const image = document.createElement("img");
      image.className = "enemy-part-image";
      image.alt = `${this.enemy.name} 石化の呪いエフェクト ${index + 1}`;
      image.draggable = false;
      image.src = `${this.enemy.parts.basePath}${fileName}`;
      image.onerror = () => {
        console.warn(`Stone curse effect image not found: ${image.src}`);
        slot.remove();
      };
      slot.append(image);
      this.element.append(slot);
      this.parts[partName] = { slot, image };
      this.applyPartLayout(partName, layout);
    });
  }

  renderStageVisualEffects() {
    const effects = this.stage?.stageVisualEffects;
    if (!effects) return;
    Object.entries(effects).forEach(([effectName, layout]) => {
      if (!layout?.enabled) return;
      const slot = document.createElement("div");
      slot.className = `stage-visual-effect stage-visual-effect-${effectName}`;
      slot.style.setProperty("--effect-width", `${layout.width}px`);
      slot.style.setProperty("--effect-height", `${layout.height}px`);
      slot.style.setProperty("--effect-x", `${layout.x}px`);
      slot.style.setProperty("--effect-y", `${layout.y}px`);
      slot.style.setProperty("--effect-opacity", layout.opacity);
      slot.style.zIndex = layout.z;
      this.element.append(slot);
    });
  }

  renderTaskFloor() {
    const floor = this.stage?.taskFloor;
    if (!floor?.image) return;
    const slot = document.createElement("div");
    slot.className = "enemy-part enemy-part-taskFloor";
    const image = document.createElement("img");
    image.className = "enemy-part-image";
    image.alt = `${this.stage.name} 床`;
    image.draggable = false;
    image.src = floor.image;
    image.onerror = () => {
      console.warn(`Task floor image not found: ${image.src}`);
      slot.remove();
    };
    slot.append(image);
    this.element.append(slot);
    this.parts.taskFloor = { slot, image };
    this.applyPartLayout("taskFloor", floor);
  }

  applyPose(poseName) {
    if (!this.parts) return;
    const pose = this.enemy.poses?.[poseName] ?? this.enemy.poses?.idle ?? this.enemy.layout;
    ["body", "head", "leftarm", "rightarm"].forEach((partName) => {
      this.applyPartLayout(partName, pose[partName] ?? this.enemy.layout[partName], partName);
    });
  }

  applyPartLayout(partName, layout) {
    const part = this.parts?.[partName]?.slot;
    if (!part || !layout) return;
    const baseLayout = this.enemy.layout?.[partName] ?? {};
    const origin = layout.origin ?? baseLayout.origin ?? { x: "50%", y: "50%" };
    part.style.setProperty("--part-x", `${layout.x}px`);
    part.style.setProperty("--part-y", `${layout.y}px`);
    part.style.setProperty("--part-scale", layout.scale);
    part.style.setProperty("--part-rotation", `${layout.rotation}deg`);
    part.style.setProperty("--part-origin-x", origin.x);
    part.style.setProperty("--part-origin-y", origin.y);
    part.style.zIndex = layout.z;
    if (layout.opacity !== undefined) part.style.setProperty("--part-opacity", layout.opacity);
  }

  showFallback() {
    this.element.classList.add("enemy-fallback");
  }

  setGuardState(state) {
    this.currentGuardState = state;
    this.element.dataset.guardState = state;
    this.updatePose();
    const labels = {
      attackable: "攻撃チャンス",
      telegraph: "ガード前兆！",
      guarding: "ガード中",
    };
    this.status.textContent = labels[state];
    this.status.dataset.state = state;
  }

  setInterferenceActive(active) {
    this.isInterferenceActive = active;
    this.element.dataset.interferenceActive = active ? "true" : "false";
    this.updatePose();
  }

  updatePose() {
    const poseNames = {
      attackable: this.isInterferenceActive ? "interference" : "idle",
      telegraph: "guardTelegraph",
      guarding: "guard",
    };
    this.applyPose(poseNames[this.currentGuardState]);
  }

  guardImpact() {
    const effect = this.parts?.guardEffect?.slot;
    if (!effect) return;
    const config = this.enemy.hitReaction?.guard ?? {};
    effect.style.setProperty("--guard-impact-scale", config.guardEffectScale ?? 1.05);
    effect.style.setProperty("--guard-impact-brightness", config.guardEffectBrightness ?? 1.4);
    effect.style.setProperty("--guard-impact-duration", `${config.durationMs ?? 220}ms`);
    effect.classList.remove("guard-impact");
    void effect.offsetWidth;
    effect.classList.add("guard-impact");
    window.setTimeout(() => effect.classList.remove("guard-impact"), config.durationMs ?? 280);
  }

  playGuardBreak(duration = 3) {
    const durationMs = duration * 1000;
    this.clearHitReaction();
    this.element.classList.remove("enemy-guard-broken");
    this.element.style.setProperty("--guard-break-duration", `${durationMs}ms`);
    void this.element.offsetWidth;
    this.element.classList.add("enemy-guard-broken");
    this.status.textContent = "ガードブレイク！";
    this.status.dataset.state = "guardBreak";
  }

  endGuardBreak() {
    this.element.classList.remove("enemy-guard-broken");
    this.setGuardState("attackable");
  }

  playGroundRumble(config = {}) {
    const durationMs = config.durationMs ?? 820;
    this.element.style.setProperty("--ground-rumble-duration", `${durationMs}ms`);
    this.element.classList.remove("enemy-ground-rumble");
    void this.element.offsetWidth;
    this.element.classList.add("enemy-ground-rumble");
    window.setTimeout(() => this.element.classList.remove("enemy-ground-rumble"), durationMs);
  }

  playFloorFlash(config = {}) {
    const floor = this.parts?.taskFloor?.slot;
    if (!floor) return;
    floor.style.setProperty("--floor-flash-duration", `${config.durationMs ?? 300}ms`);
    floor.style.setProperty("--floor-flash-intensity", config.intensity ?? 1.25);
    floor.classList.remove("floor-flash");
    void floor.offsetWidth;
    floor.classList.add("floor-flash");
    window.setTimeout(() => floor.classList.remove("floor-flash"), config.durationMs ?? 300);
  }

  startStoneCurse() {
    this.element.classList.remove("enemy-stone-curse");
    void this.element.offsetWidth;
    this.element.classList.add("enemy-stone-curse");
  }

  endStoneCurse() {
    this.element.classList.remove("enemy-stone-curse");
  }

  playStoneCurse() {
    this.startStoneCurse();
    window.setTimeout(() => this.endStoneCurse(), 760);
  }

  playDefeatAnimation() {
    this.clearHitReaction();
    this.endGuardBreak();
    this.endStoneCurse();
    this.element.classList.remove("enemy-timeup");
    this.element.classList.add("enemy-defeated");
  }

  playTimeUpAnimation() {
    this.clearHitReaction();
    this.endGuardBreak();
    this.endStoneCurse();
    this.element.classList.remove("enemy-defeated");
    this.element.classList.add("enemy-timeup");
  }

  playHitReaction({ type = "small", direction = "center" } = {}) {
    const priorities = { small: 1, medium: 2, guard: 3, large: 4 };
    const priority = priorities[type] ?? priorities.small;
    if (priority < this.hitPriority) return;

    const config = this.enemy.hitReaction?.[type] ?? this.enemy.hitReaction?.small;
    if (!config || !this.parts) return;

    window.clearTimeout(this.hitTimer);
    this.hitPriority = priority;
    this.element.dataset.hitActive = "true";

    const vector = this.getHitVector(direction);
    this.applyHitPart("body", {
      x: vector.x * config.bodyMove,
      y: vector.y * config.bodyMove,
      rotation: 0,
      scale: config.bodyScale ?? 1,
      brightness: config.brightness,
      durationMs: config.durationMs,
      reboundY: type === "large" ? -(config.verticalShake ?? 0) : 0,
    });
    this.applyHitPart("head", {
      x: vector.x * config.headMove,
      y: vector.y * config.headMove,
      rotation: (vector.x || 1) * (config.headRotation ?? 1),
      scale: type === "large" ? 1.02 : 1,
      brightness: config.brightness,
      durationMs: config.durationMs,
      reboundY: type === "large" ? -(config.verticalShake ?? 0) * 1.15 : 0,
    });
    this.applyHitPart("leftarm", {
      x: -config.armMove,
      y: vector.y * Math.min(config.armMove, config.bodyMove),
      rotation: -config.armRotation,
      scale: type === "large" ? 1.02 : 1,
      brightness: config.brightness,
      durationMs: config.durationMs,
      reboundY: type === "large" ? -(config.verticalShake ?? 0) * 0.9 : 0,
      delayMs: type === "large" ? 50 : 45,
    });
    this.applyHitPart("rightarm", {
      x: config.armMove,
      y: vector.y * Math.min(config.armMove, config.bodyMove),
      rotation: config.armRotation,
      scale: type === "large" ? 1.02 : 1,
      brightness: config.brightness,
      durationMs: config.durationMs,
      reboundY: type === "large" ? -(config.verticalShake ?? 0) * 0.9 : 0,
      delayMs: type === "large" ? 60 : 55,
    });

    this.hitTimer = window.setTimeout(() => this.clearHitReaction(), config.durationMs + 90);
  }

  applyHitPart(partName, settings) {
    const image = this.parts?.[partName]?.image;
    if (!image) return;
    image.classList.remove("hit-reaction");
    image.style.setProperty("--hit-x", `${settings.x}px`);
    image.style.setProperty("--hit-y", `${settings.y}px`);
    image.style.setProperty("--hit-rotation", `${settings.rotation}deg`);
    image.style.setProperty("--hit-scale", settings.scale);
    image.style.setProperty("--hit-brightness", settings.brightness);
    image.style.setProperty("--hit-duration", `${settings.durationMs}ms`);
    image.style.setProperty("--hit-delay", `${settings.delayMs ?? 0}ms`);
    image.style.setProperty("--hit-rebound-y", `${settings.reboundY ?? 0}px`);
    void image.offsetWidth;
    image.classList.add("hit-reaction");
  }

  clearHitReaction() {
    ["body", "head", "leftarm", "rightarm"].forEach((partName) => {
      this.parts?.[partName]?.image.classList.remove("hit-reaction");
    });
    this.element.dataset.hitActive = "false";
    this.hitPriority = 0;
  }

  getHitVector(direction) {
    const vectors = {
      right: { x: -1, y: 0 },
      left: { x: 1, y: 0 },
      up: { x: 0, y: 1 },
      down: { x: 0, y: -1 },
      center: { x: 0, y: -1 },
    };
    return vectors[direction] ?? vectors.center;
  }
}
