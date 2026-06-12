
class BattleScene {
  constructor(context, params) {
    this.context = context;
    this.stage = stageDefinitions.find((stage) => stage.id === params.stageId) ?? stageDefinitions[0];
    this.enemy = enemyDefinitions[this.stage.enemyId];
    this.state = new BattleState(this.stage, this.enemy);
    this.unsubscribe = null;
    this.unsubscribeDrag = null;
    this.introTimers = [];
    this.endTimers = [];
    this.lastTime = 0;
    this.raf = 0;
  }

  mount(root) {
    this.context.game.setGameState("battleIntro");
    this.root = root;
    root.className = "game-frame battle-screen battle-intro";
    root.style.setProperty("--battle-bg", `url("../${this.stage.farBackground ?? this.stage.background}")`);
    root.innerHTML = `
      <section class="battle-hud">
        <div class="hud-number"><span>TIME</span><strong data-time>90.0</strong><small>残り</small></div>
        <div class="boss-hud">
          <h1 data-enemy-name></h1>
          <div class="hp-frame"><div class="hp-fill" data-hp-fill></div><span data-hp-text></span></div>
        </div>
        <div class="hud-number"><span>COMBO</span><strong data-combo>0</strong></div>
      </section>
      <section class="enemy-zone">
        <div class="enemy" data-enemy></div>
        <div class="battle-status" data-battle-status>攻撃チャンス</div>
        <div class="toast" data-toast></div>
      </section>
      <div class="battle-buff-status" data-buff-status></div>
      <section class="task-zone">
        <div class="task-slot" data-task-slot></div>
      </section>
      <section class="skill-zone">
        <div class="gauge-label">必殺ゲージ</div>
        <div class="gauge-frame"><div class="gauge-fill" data-gauge-fill></div><span data-gauge-text></span></div>
        <div class="skill-cards" data-skill-cards></div>
      </section>
      <div class="hit-effect" data-hit-effect></div>
      <div class="combo-bonus-popup" data-combo-bonus-popup></div>
      <div class="slash-layer" data-slash-layer></div>
      <div class="sp-charge-overlay" data-sp-charge-overlay>
        <div class="sp-charge-focus"></div>
        <div class="sp-charge-line"></div>
        <div class="sp-charge-particles"></div>
      </div>
      <div class="battle-end-overlay" data-battle-end-overlay></div>
      <div class="intro-fade" data-intro-fade></div>
      <div class="countdown-overlay" data-countdown-overlay></div>
    `;
    this.skillCardsElement = root.querySelector("[data-skill-cards]");
    this.hitEffectElement = root.querySelector("[data-hit-effect]");
    this.comboBonusElement = root.querySelector("[data-combo-bonus-popup]");
    this.buffStatusElement = root.querySelector("[data-buff-status]");
    this.countdownElement = root.querySelector("[data-countdown-overlay]");
    this.battleEndOverlayElement = root.querySelector("[data-battle-end-overlay]");
    this.guardBreakCards = [];
    this.skillCards = [];
    this.lastGuardBreakReady = null;
    this.lastBuffText = "";
    this.hud = new Hud(root, gameConfig);
    this.toast = new ToastMessage(root);
    this.enemyController = new EnemyController(root, this.enemy, this.stage);
    this.taskController = new TaskController(root, this.stage);
    this.slashEffectController = new SlashEffectController(root, gameConfig.slashEffect);
    this.skillController = new SkillController(this.stage, this.state, {
      damage: (amount, strong) => this.applySkillDamage(amount, strong ? "large" : "small", "center"),
      canGuardBreak: () => this.canUseGuardBreak(),
      guardBreak: (skill) => this.activateGuardBreak(skill),
      announce: (message) => this.toast.show(message, "skill"),
    });
    this.behaviorScheduler = new BossBehaviorScheduler(
      this.enemy,
      this.state,
      {
        onGuardState: (guardState) => {
          this.state.guardState = guardState;
          this.enemyController.setGuardState(guardState);
        },
        onInterferenceActive: (active) => this.enemyController.setInterferenceActive(active),
        onAnnounce: (message) => this.toast.show(message, "interference"),
        onGroundRumbleWindup: (effect) => {
          this.enemyController.playGroundRumble(effect.bossMotion);
        },
        onGroundRumbleImpact: (effect) => {
          this.context.audio.play("groundRumbleImpact", 0.9);
          this.taskController.playGroundRumble(effect.taskBounce);
          this.enemyController.playFloorFlash(effect.floorFlash);
          this.playScreenShake("normal", effect.screenShake);
        },
        shouldDeferStoneCurse: () => this.context.input.isPointerActive?.() ?? false,
        onStoneCurseStart: (definition) => this.startStoneCurse(definition),
        onStoneCurseTimeout: () => this.taskController.clearStoneCurse("timeout"),
        onStunStart: (duration) => this.enemyController.playGuardBreak(duration),
        onStunEnd: () => this.enemyController.endGuardBreak(),
      },
    );
    this.hud.setEnemy(this.enemy.name);
    this.enemyController.setGuardState("attackable");
    this.hud.update(this.state);
    this.unsubscribe = this.context.input.subscribe((flick) => this.handleFlick(flick));
    this.unsubscribeDrag = this.context.input.subscribeDrag((drag) => this.handleDrag(drag));
    this.startIntroSequence();
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame((time) => this.loop(time));
  }

  loop(time) {
    const dt = Math.min(0.05, (time - this.lastTime) / 1000);
    this.lastTime = time;
    if (!this.state.isBattleEnded) {
      if (this.state.battlePhase === "playing") {
        this.state.timeRemaining -= dt;
        this.behaviorScheduler.update(dt);
        this.skillController.update(dt);
        if (this.state.enemyHp <= 0) {
          this.startVictorySequence();
        } else if (this.state.timeRemaining <= 0) {
          this.startTimeUpSequence();
        }
      }
      this.hud.update(this.state);
      this.updateBuffStatus();
      this.updateSkillCardAvailability();
    }
    this.raf = requestAnimationFrame((nextTime) => this.loop(nextTime));
  }

  handleFlick(flick) {
    if (this.state.isBattleEnded) return;
    if (this.state.battlePhase !== "playing") return;
    this.resetDragPreviews();
    if (this.taskController.isStoneCurseActive()) return;
    if (this.trySkillFlick(flick)) return;
    if (!this.taskController.isPointInInputArea(flick.startX, flick.startY)) return;
    if (!this.taskController.current || flick.direction !== this.taskController.current.direction) return;
    this.resolveTaskAction();
  }

  resolveTaskAction() {
    if (this.state.guardState === "guarding") {
      this.state.guardHitCount += 1;
      this.state.breakCombo();
      this.state.timeRemaining = Math.max(0, this.state.timeRemaining - this.enemy.guard.penaltyTime);
      this.toast.show(`GUARD! -${this.enemy.guard.penaltyTime}秒`, "danger");
      this.enemyController.guardImpact();
      this.playScreenShake();
      this.taskController.next();
      return;
    }
    const direction = this.taskController.current.direction;
    const baseDamage = this.taskController.current.damage ?? gameConfig.baseAttackDamage;
    this.state.addCombo();
    const comboBonus = getComboBonus(this.state.combo);
    const reactionType = this.state.combo % 5 === 0 ? "medium" : "small";
    if (reactionType === "medium") this.playScreenShake("soft");
    this.applyNormalTaskDamage(baseDamage, reactionType, direction, comboBonus);
    if (this.state.enemyHp <= 0) return;
    this.state.addGauge(this.taskController.current.gaugeValue, gameConfig.specialGaugeMax);
    this.taskController.consumeSuccess();
    if (this.state.isSpecialReady && this.skillController.candidates.length === 0) {
      this.renderSkillCandidates();
    }
  }

  handleDrag(drag) {
    if (this.state.isBattleEnded) return;
    if (this.state.battlePhase !== "playing") return;
    if (drag.phase === "start") this.taskController.updateInputRect();
    if (this.taskController.isStoneCurseActive()) {
      this.resetDragPreviews();
      if (
        drag.phase === "end" &&
        drag.distance < gameConfig.flickMinDistance &&
        this.taskController.isPointInInputArea(drag.startX, drag.startY)
      ) {
        this.taskController.handleStoneCurseTap();
      }
      return;
    }
    const card = drag.startTarget.closest?.("[data-skill-side]");
    if (card) {
      this.previewSkillDrag(card, drag);
      if (
        drag.phase === "move" &&
        drag.direction === "up" &&
        drag.distance >= gameConfig.flickMinDistance
      ) {
        const activated = this.skillController.tryActivate(card.dataset.skillSide);
        if (!activated) {
          this.context.input.cancelCurrentGesture();
          this.resetSkillDrag(card);
          return;
        }
        this.context.audio.play("slashSmall", 0.42);
        card.classList.add("skill-card-selected");
        this.context.input.cancelCurrentGesture();
        this.skillCardsElement.replaceChildren();
        this.guardBreakCards = [];
        this.skillCards = [];
        this.lastGuardBreakReady = null;
        this.hud.update(this.state);
      }
      return;
    }
    if (!this.taskController.isPointInInputArea(drag.startX, drag.startY)) {
      this.taskController.resetDrag();
      return;
    }
    if (drag.phase === "end") {
      this.taskController.resetDrag();
      return;
    }
    this.taskController.previewDrag(drag);
    if (
      drag.phase === "move" &&
      this.taskController.current &&
      drag.direction === this.taskController.current.direction &&
      drag.distance >= gameConfig.flickMinDistance
    ) {
      this.context.input.cancelCurrentGesture();
      this.resolveTaskAction();
    }
  }

  startStoneCurse(definition) {
    this.state.activeTaskBlocker = {
      type: "stoneCurse",
      remainingTaps: definition.requiredTaps ?? 6,
      maxTaps: definition.requiredTaps ?? 6,
      currentTapCount: 0,
      isActive: true,
    };
    this.enemyController.startStoneCurse();
    this.taskController.startStoneCurse(definition, {
      onTap: (progress) => {
        if (!this.state.activeTaskBlocker) return;
        this.state.activeTaskBlocker.currentTapCount = progress.currentTapCount;
        this.state.activeTaskBlocker.remainingTaps = progress.remainingTaps;
      },
      onComplete: () => {
        this.state.activeTaskBlocker = null;
        this.enemyController.endStoneCurse();
        this.behaviorScheduler.completeCurrentInterference("stone_curse");
      },
    });
  }

  previewSkillDrag(card, drag) {
    if (drag.phase === "end") {
      this.resetSkillDrag(card);
      return;
    }
    if (drag.phase !== "move") return;
    if (!this.state.isSpecialReady || this.state.guardState === "guarding" || drag.direction !== "up") {
      this.resetSkillDrag(card);
      return;
    }
    const offset = -Math.min(gameConfig.flickMinDistance, Math.max(0, -drag.dy));
    card.style.setProperty("--skill-drag-y", `${offset}px`);
    card.classList.add("is-dragging");
  }

  resetSkillDrag(card) {
    card.style.setProperty("--skill-drag-y", "0px");
    card.classList.remove("is-dragging");
  }

  resetDragPreviews() {
    this.taskController?.resetDrag();
    this.skillCards.forEach((card) => this.resetSkillDrag(card));
  }

  trySkillFlick(flick) {
    if (flick.direction !== "up") return false;
    const card = flick.startTarget.closest?.("[data-skill-side]");
    if (!card) return false;
    const activated = this.skillController.tryActivate(card.dataset.skillSide);
    if (activated) {
      this.context.audio.play("slashSmall", 0.42);
      card.classList.add("skill-card-selected");
      this.skillCardsElement.replaceChildren();
      this.guardBreakCards = [];
      this.skillCards = [];
      this.lastGuardBreakReady = null;
      this.hud.update(this.state);
    }
    return true;
  }

  canUseGuardBreak() {
    return (
      this.state.battlePhase === "playing" &&
      this.state.guardState === "guarding" &&
      this.state.currentBossAction === "guard" &&
      !this.state.enemyStatus.isStunned &&
      !this.state.activeTaskBlocker
    );
  }

  activateGuardBreak(skill) {
    const stunDuration = skill.stunDuration ?? 3;
    const afterStunCooldown = skill.afterStunCooldown ?? 1;
    this.toast.show("ガードブレイク！", "skill");
    this.context.audio.play("spGuardBreak", 0.9);
    this.playScreenShake("normal", { strength: 7, durationMs: 280 });
    this.behaviorScheduler.startStun(stunDuration, afterStunCooldown);
  }

  updateSkillCardAvailability() {
    if (!this.guardBreakCards.length) return;
    const ready = this.canUseGuardBreak();
    if (ready === this.lastGuardBreakReady) return;
    this.lastGuardBreakReady = ready;
    this.guardBreakCards.forEach((card) => {
      card.classList.toggle("skill-card-locked", !ready);
      card.classList.toggle("skill-card-ready", ready);
    });
  }

  updateBuffStatus() {
    const multiHitBoost = this.skillController.getMultiHitBoost();
    const text = multiHitBoost ? `連撃強化中 ${Math.ceil(multiHitBoost.remaining)}秒` : "";
    if (text === this.lastBuffText) return;
    this.lastBuffText = text;
    if (!multiHitBoost) {
      this.buffStatusElement.textContent = "";
      this.buffStatusElement.classList.remove("is-active");
      return;
    }
    this.buffStatusElement.textContent = text;
    this.buffStatusElement.classList.add("is-active");
  }

  applySkillDamage(amount, reactionType = "large", direction = "center") {
    if (reactionType === "large") {
      this.startBigDamageCharge(amount, direction);
      return;
    }
    const comboBonus = getComboBonus(this.state.combo);
    const damage = this.applyComboBonus(amount, comboBonus);
    this.applyDamage(damage, reactionType, direction, comboBonus);
  }

  startBigDamageCharge(amount, direction = "center") {
    if (this.state.isBattleEnded) return;
    const chargeMs = 600;
    this.state.battlePhase = "skillCutin";
    this.resetDragPreviews();
    this.context.input.cancelCurrentGesture();
    this.context.audio.play("spBigDamageSlash", 0.95);
    this.root.classList.remove("sp-big-damage-charging");
    void this.root.offsetWidth;
    this.root.classList.add("sp-big-damage-charging");
    window.setTimeout(() => {
      this.root.classList.remove("sp-big-damage-charging");
      if (this.state.isBattleEnded) return;
      this.state.battlePhase = "playing";
      const comboBonus = getComboBonus(this.state.combo);
      const damage = this.applyComboBonus(amount, comboBonus);
      this.applyDamage(damage, "large", direction, comboBonus, { skipAttackSound: true });
    }, chargeMs);
  }

  applyNormalTaskDamage(baseDamage, reactionType, direction, comboBonus) {
    const multiHitBoost = this.skillController.getMultiHitBoost();
    if (!multiHitBoost) {
      this.applyDamage(this.applyComboBonus(baseDamage, comboBonus), reactionType, direction, comboBonus);
      return;
    }

    const hitCount = multiHitBoost.hitCount ?? 3;
    const hitMultiplier = multiHitBoost.damagePerHitMultiplier ?? 1;
    const angleOffsets = [0, -15, 15];
    this.state.comboBoostStats.taskSuccesses += 1;
    this.state.comboBoostStats.extraHits += Math.max(0, hitCount - 1);
    this.taskController.playMultiHitShake();

    for (let i = 0; i < hitCount; i += 1) {
      window.setTimeout(() => {
        if (this.state.isBattleEnded || this.state.battlePhase !== "playing") return;
        const damage = this.applyComboBonus(baseDamage * hitMultiplier, comboBonus);
        const isLastHit = i === hitCount - 1;
        this.applyDamage(damage, isLastHit ? reactionType : "small", direction, comboBonus, {
          showComboBonus: i === 0,
          angleOffset: angleOffsets[i] ?? 0,
          playReaction: isLastHit,
          hitLabel: `+${damage}`,
        });
      }, i * 80);
    }
  }

  applyComboBonus(amount, comboBonus) {
    const multiplier = comboBonus?.multiplier ?? 1;
    return Math.max(1, Math.round(amount * multiplier));
  }

  applyDamage(amount, reactionType = "small", direction = "center", comboBonus = null, options = {}) {
    const damage = this.state.addDamage(amount);
    if (reactionType === "large") {
      this.playHitStop();
      this.playScreenShake();
    }
    if (!options.skipAttackSound) this.playAttackSound(reactionType);
    this.slashEffectController.playSlash({ direction, power: reactionType, angleOffset: options.angleOffset ?? 0 });
    if (options.playReaction !== false) this.enemyController.playHitReaction({ type: reactionType, direction });
    const effect = this.hitEffectElement;
    effect.textContent = options.hitLabel ?? (reactionType === "large" ? `-${damage}!` : `+${damage}`);
    effect.classList.remove("hit-pop", "big");
    if (reactionType === "large") effect.classList.add("big");
    this.restartClass(effect, "hit-pop");
    if (comboBonus && damage > 0 && options.showComboBonus !== false) this.showComboBonusPopup(comboBonus);
    if (this.state.enemyHp <= 0) this.startVictorySequence();
  }

  showComboBonusPopup(comboBonus) {
    const popup = this.comboBonusElement;
    popup.textContent = `${comboBonus.combo}Combo!! ×${comboBonus.multiplier.toFixed(1)}`;
    popup.dataset.color = comboBonus.colorType;
    popup.classList.remove("combo-bonus-pop");
    this.restartClass(popup, "combo-bonus-pop");
  }

  playAttackSound(reactionType) {
    const soundId = reactionType === "small" ? "slashSmall" : "slashMedium";
    const volume = reactionType === "large" ? 0.95 : reactionType === "medium" ? 0.82 : 0.72;
    this.context.audio.play(soundId, volume);
  }

  playScreenShake(type = "normal", options = {}) {
    this.root.classList.remove("screen-shake", "screen-shake-soft");
    const defaultStrength = type === "soft" ? 4 : 8;
    const strength = options.strength ?? defaultStrength;
    this.root.style.setProperty("--screen-shake-a", `${strength}px`);
    this.root.style.setProperty("--screen-shake-a-neg", `${-strength}px`);
    this.root.style.setProperty("--screen-shake-b", `${strength * 0.625}px`);
    this.root.style.setProperty("--screen-shake-b-neg", `${strength * -0.625}px`);
    this.root.style.setProperty("--screen-shake-duration", `${options.durationMs ?? 220}ms`);
    this.restartClass(this.root, type === "soft" ? "screen-shake-soft" : "screen-shake");
  }

  playHitStop() {
    this.root.classList.remove("hit-stop");
    this.restartClass(this.root, "hit-stop");
    window.setTimeout(() => this.root.classList.remove("hit-stop"), 120);
  }

  restartClass(element, className) {
    requestAnimationFrame(() => {
      if (!element.isConnected) return;
      element.classList.add(className);
    });
  }

  startIntroSequence() {
    this.state.battlePhase = "intro";
    this.root.classList.add("battle-intro");
    this.queueIntroTimer(() => this.root.classList.add("battle-revealed"), 60);
    this.queueIntroTimer(() => this.root.classList.add("boss-intro-visible"), 420);
    this.queueIntroTimer(() => this.startCountdown(), 1500);
  }

  startCountdown() {
    this.state.battlePhase = "countdown";
    this.root.classList.add("battle-countdown");
    const overlay = this.countdownElement;
    const steps = [
      { text: "3", duration: 1000 },
      { text: "2", duration: 1000 },
      { text: "1", duration: 1000 },
      { text: "START", duration: 650, start: true },
    ];
    let elapsed = 0;
    steps.forEach((step) => {
      this.queueIntroTimer(() => {
        overlay.textContent = step.text;
        overlay.classList.remove("countdown-pop", "start");
        if (step.start) overlay.classList.add("start");
        void overlay.offsetWidth;
        overlay.classList.add("countdown-pop");
      }, elapsed);
      elapsed += step.duration;
    });
    this.queueIntroTimer(() => this.startBattle(), elapsed);
  }

  startBattle() {
    this.context.game.setGameState("playing");
    this.state.battlePhase = "playing";
    this.root.classList.remove("battle-intro", "battle-countdown");
    this.root.classList.add("battle-playing");
    this.countdownElement.textContent = "";
    this.taskController.next();
    this.hud.update(this.state);
  }

  queueIntroTimer(callback, delayMs) {
    const timer = window.setTimeout(callback, delayMs);
    this.introTimers.push(timer);
    return timer;
  }

  renderSkillCandidates() {
    const cards = this.skillCardsElement;
    cards.replaceChildren();
    this.skillController.prepareCandidates().forEach((skill, index) => {
      cards.append(renderSkillCard(skill, index === 0 ? "left" : "right"));
    });
    this.skillCards = Array.from(cards.querySelectorAll("[data-skill-side]"));
    this.guardBreakCards = Array.from(cards.querySelectorAll("[data-skill-id='guard_break']"));
    this.lastGuardBreakReady = null;
    this.updateSkillCardAvailability();
  }

  startVictorySequence() {
    if (this.state.isBattleEnding) return;
    this.state.isBattleEnding = true;
    this.state.isBattleEnded = true;
    this.state.battlePhase = "victory";
    this.root.classList.add("battle-ending", "battle-victory");
    this.stopBattleSystems();
    this.playScreenShake("normal", { strength: 10, durationMs: 720 });
    this.enemyController.playDefeatAnimation();
    this.showBattleEndOverlay("clear");
    this.queueEndTimer(() => this.finishBattleAndShowResult("clear"), 5800);
  }

  startTimeUpSequence() {
    if (this.state.isBattleEnding) return;
    this.state.isBattleEnding = true;
    this.state.isBattleEnded = true;
    this.state.battlePhase = "timeup";
    this.state.timeRemaining = 0;
    this.root.classList.add("battle-ending", "battle-timeup");
    this.stopBattleSystems();
    this.enemyController.playTimeUpAnimation();
    this.showBattleEndOverlay("timeup");
    this.queueEndTimer(() => this.finishBattleAndShowResult("timeup"), 1900);
  }

  stopBattleSystems() {
    this.context.input.cancelCurrentGesture();
    this.resetDragPreviews();
    this.taskController.clearDisplay();
    this.enemyController.endStoneCurse();
    this.enemyController.setInterferenceActive(false);
    this.skillCardsElement.replaceChildren();
    this.guardBreakCards = [];
    this.skillCards = [];
    this.lastGuardBreakReady = null;
  }

  showBattleEndOverlay(result) {
    const overlay = this.battleEndOverlayElement;
    const isClear = result === "clear";
    overlay.replaceChildren();
    overlay.className = `battle-end-overlay ${isClear ? "clear" : "timeup"}`;
    const flash = document.createElement("div");
    flash.className = "battle-end-flash";
    const remnant = document.createElement("div");
    remnant.className = "battle-core-remnant";
    const title = document.createElement("div");
    title.className = "battle-end-title";
    title.textContent = isClear ? "CLEAR" : "TIME UP";
    overlay.append(flash);
    if (isClear) {
      this.spawnDefeatParticles(overlay);
      this.queueEndTimer(() => overlay.append(remnant), 1960);
      this.queueEndTimer(() => overlay.append(title), 3000);
    } else {
      overlay.append(title);
    }
  }

  spawnDefeatParticles(overlay) {
    const count = navigator.maxTouchPoints > 0 ? 18 : 34;
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement("b");
      particle.className = i % 4 === 0 ? "defeat-stone-particle" : "defeat-light-particle";
      const angle = Math.random() * Math.PI * 2;
      const distance = 80 + Math.random() * 220;
      particle.style.setProperty("--defeat-x", `${360 + (Math.random() - 0.5) * 120}px`);
      particle.style.setProperty("--defeat-y", `${430 + (Math.random() - 0.5) * 110}px`);
      particle.style.setProperty("--defeat-dx", `${Math.cos(angle) * distance}px`);
      particle.style.setProperty("--defeat-dy", `${Math.sin(angle) * distance}px`);
      particle.style.setProperty("--defeat-rotation", `${Math.random() * 220}deg`);
      overlay.append(particle);
    }
  }

  queueEndTimer(callback, delayMs) {
    const timer = window.setTimeout(callback, delayMs);
    this.endTimers.push(timer);
    return timer;
  }

  finishBattleAndShowResult(result) {
    this.state.battlePhase = "result";
    cancelAnimationFrame(this.raf);
    this.context.game.go(ResultScene, { result, stageId: this.stage.id, state: this.state });
  }

  end(result) {
    this.state.isBattleEnded = true;
    this.state.battlePhase = "result";
    cancelAnimationFrame(this.raf);
    this.context.game.go(ResultScene, { result, stageId: this.stage.id, state: this.state });
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.introTimers.forEach((timer) => window.clearTimeout(timer));
    this.endTimers.forEach((timer) => window.clearTimeout(timer));
    this.unsubscribe?.();
    this.unsubscribeDrag?.();
  }
}
