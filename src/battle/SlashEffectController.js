class SlashEffectController {
  constructor(root, config) {
    this.root = root;
    this.layer = root.querySelector("[data-slash-layer]");
    this.config = config;
    this.isTouchDevice = navigator.maxTouchPoints > 0;
    this.effectScale = this.isTouchDevice ? 0.18 : 1;
    this.maxChildren = this.isTouchDevice ? 24 : 90;
  }

  playSlash({ direction = "right", power = "small", angleOffset = 0 } = {}) {
    if (!this.layer) return;
    const settings = this.config[power] ?? this.config.small;
    const slashCount = power === "large" ? 3 : 1;
    for (let i = 0; i < slashCount; i += 1) {
      if (i === 0) {
        this.createSlash(direction, power, settings, i, angleOffset);
      } else {
        window.setTimeout(() => this.createSlash(direction, power, settings, i, angleOffset), i * 80);
      }
    }
    const impactDelay = Math.min(90, settings.durationMs * 0.22);
    window.setTimeout(() => this.createImpactParticles(power, settings), impactDelay);
  }

  createSlash(direction, power, settings, index, angleOffset = 0) {
    this.pruneLayer();
    const slash = document.createElement("div");
    slash.className = `slash-effect ${power}`;
    const motion = this.getMotion(direction, index);
    const angle = this.getAngle(motion, index, power) + angleOffset;
    slash.style.setProperty("--slash-x", `${motion.x}px`);
    slash.style.setProperty("--slash-y", `${motion.y}px`);
    slash.style.setProperty("--slash-travel-x", `${motion.travelX}px`);
    slash.style.setProperty("--slash-travel-y", `${motion.travelY}px`);
    slash.style.setProperty("--slash-travel-x-35", `${motion.travelX * 0.35}px`);
    slash.style.setProperty("--slash-travel-y-35", `${motion.travelY * 0.35}px`);
    slash.style.setProperty("--slash-travel-x-78", `${motion.travelX * 0.78}px`);
    slash.style.setProperty("--slash-travel-y-78", `${motion.travelY * 0.78}px`);
    slash.style.setProperty("--slash-angle", `${angle}deg`);
    slash.style.setProperty("--slash-length", `${settings.length}px`);
    slash.style.setProperty("--slash-thickness", `${settings.thickness}px`);
    slash.style.setProperty("--slash-duration", `${settings.durationMs}ms`);
    slash.style.setProperty("--slash-glow-soft", `${18 * settings.glow}px`);
    slash.style.setProperty("--slash-glow-strong", `${34 * settings.glow}px`);
    this.layer.append(slash);
    this.createTrailParticles(motion, power, settings);
    window.setTimeout(() => slash.remove(), settings.durationMs + 120);
  }

  createImpactParticles(power, settings) {
    this.pruneLayer();
    const spark = document.createElement("div");
    spark.className = `slash-spark ${power}`;
    spark.style.setProperty("--spark-duration", `${settings.durationMs}ms`);
    spark.style.setProperty("--spark-size", `${power === "large" ? 132 : power === "medium" ? 96 : 70}px`);
    const sparkCount = this.scaledCount(settings.sparkCount, 4);
    for (let i = 0; i < sparkCount; i += 1) {
      const ray = document.createElement("i");
      ray.style.setProperty("--spark-angle", `${(360 / sparkCount) * i + Math.random() * 8}deg`);
      ray.style.setProperty("--spark-distance", `${power === "large" ? 56 + Math.random() * 22 : 30 + Math.random() * 14}px`);
      spark.append(ray);
    }
    this.layer.append(spark);
    this.createDustParticles(power, settings);
    this.createStoneParticles(power);
    window.setTimeout(() => spark.remove(), settings.durationMs + 160);
  }

  createTrailParticles(motion, power, settings) {
    const count = this.scaledCount(power === "large" ? 18 : power === "medium" ? 10 : 7, 3);
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement("b");
      particle.className = `slash-trail-particle ${power}`;
      const progress = 0.18 + Math.random() * 0.58;
      const lag = Math.random() * 12;
      const x = motion.x + motion.travelX * progress - motion.travelX * 0.16 + (Math.random() - 0.5) * 34;
      const y = motion.y + motion.travelY * progress - motion.travelY * 0.16 + (Math.random() - 0.5) * 34 + 20;
      particle.style.setProperty("--particle-x", `${x}px`);
      particle.style.setProperty("--particle-y", `${y}px`);
      particle.style.setProperty("--particle-dx", `${-motion.travelX * 0.12 + (Math.random() - 0.5) * 22}px`);
      particle.style.setProperty("--particle-dy", `${-motion.travelY * 0.12 + (Math.random() - 0.5) * 22}px`);
      particle.style.setProperty("--particle-delay", `${lag}ms`);
      particle.style.setProperty("--particle-duration", `${Math.min(360, settings.durationMs + 80)}ms`);
      this.layer.append(particle);
      window.setTimeout(() => particle.remove(), settings.durationMs + 260);
    }
  }

  createDustParticles(power, settings) {
    const count = this.scaledCount(power === "large" ? 24 : power === "medium" ? 13 : 8, 4);
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement("b");
      particle.className = `slash-dust-particle ${power}`;
      const angle = Math.random() * Math.PI * 2;
      const distance = power === "large" ? 52 + Math.random() * 44 : 24 + Math.random() * 24;
      particle.style.setProperty("--particle-x", `${360 + (Math.random() - 0.5) * 28}px`);
      particle.style.setProperty("--particle-y", `${530 + (Math.random() - 0.5) * 28}px`);
      particle.style.setProperty("--particle-dx", `${Math.cos(angle) * distance}px`);
      particle.style.setProperty("--particle-dy", `${Math.sin(angle) * distance}px`);
      particle.style.setProperty("--particle-duration", `${Math.min(520, settings.durationMs + 140)}ms`);
      this.layer.append(particle);
      window.setTimeout(() => particle.remove(), settings.durationMs + 300);
    }
  }

  createStoneParticles(power) {
    const count = this.scaledCount(power === "large" ? 10 : power === "medium" ? 5 : 3, 2);
    for (let i = 0; i < count; i += 1) {
      const shard = document.createElement("b");
      shard.className = `slash-stone-particle ${power}`;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const distance = power === "large" ? 62 + Math.random() * 34 : 30 + Math.random() * 22;
      shard.style.setProperty("--particle-x", `${360 + (Math.random() - 0.5) * 36}px`);
      shard.style.setProperty("--particle-y", `${540 + (Math.random() - 0.5) * 26}px`);
      shard.style.setProperty("--particle-dx", `${Math.cos(angle) * distance}px`);
      shard.style.setProperty("--particle-dy", `${Math.sin(angle) * distance + 24}px`);
      shard.style.setProperty("--particle-rotation", `${Math.random() * 180}deg`);
      this.layer.append(shard);
      window.setTimeout(() => shard.remove(), 620);
    }
  }

  getAngle(motion, index, power) {
    const baseAngle = Math.atan2(motion.travelY, motion.travelX) * (180 / Math.PI);
    const spread = power === "large" ? [-10, 10, 0][index] ?? 0 : 0;
    return baseAngle + spread;
  }

  scaledCount(count, min = 1) {
    const mobileMin = this.isTouchDevice ? Math.min(min, 1) : min;
    return Math.max(mobileMin, Math.round(count * this.effectScale));
  }

  pruneLayer() {
    while (this.layer.childElementCount > this.maxChildren) {
      this.layer.firstElementChild?.remove();
    }
  }

  getMotion(direction, index) {
    const offsets = [-14, 14, 0];
    const offset = offsets[index] ?? 0;
    const motions = {
      right: { x: 245, y: 675 + offset, travelX: 150, travelY: -170 },
      left: { x: 475, y: 675 + offset, travelX: -150, travelY: -170 },
      up: { x: 360 + offset, y: 695, travelX: 0, travelY: -230 },
      down: { x: 360 + offset, y: 400, travelX: 0, travelY: 120 },
      center: { x: 360 + offset, y: 530 + index * 12, travelX: 0, travelY: -40 },
    };
    return motions[direction] ?? motions.right;
  }
}
