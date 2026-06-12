class BossBehaviorScheduler {
  constructor(enemy, state, callbacks = {}) {
    this.enemy = enemy;
    this.state = state;
    this.callbacks = callbacks;
    this.pattern = enemy.behaviorPattern;
    this.actionState = "idle";
    this.currentAction = null;
    this.interferencePhase = null;
    this.pendingAction = null;
    this.lastAction = null;
    this.sameActionCount = 0;
    this.stunCooldownAfter = 1;
    this.timer = this.pattern?.initialDelay ?? 3;
    this.setStateFields();
  }

  update(dt) {
    if (!this.pattern || this.state.isBattleEnded) return;
    if (this.actionState === "stunned") {
      this.state.enemyStatus.stunRemaining = Math.max(0, this.timer - dt);
    }
    this.timer -= dt;
    if (this.timer > 0) return;

    if (this.actionState === "idle") {
      this.startNextAction();
      return;
    }
    if (this.actionState === "guardTelegraph") {
      this.startGuard();
      return;
    }
    if (this.actionState === "guard") {
      this.endGuard();
      return;
    }
    if (this.actionState === "interference") {
      this.advanceInterference();
      return;
    }
    if (this.actionState === "cooldown") {
      this.enterIdle();
      return;
    }
    if (this.actionState === "stunned") {
      this.endStun();
    }
  }

  startNextAction() {
    const action = this.pendingAction ?? this.pickWeightedAction();
    if (!this.pendingAction) this.rememberAction(action);
    if (action === "guard") {
      this.pendingAction = null;
      this.startGuardTelegraph();
      return;
    }
    if (action === "ground_rumble") {
      this.pendingAction = null;
      this.startGroundRumble();
      return;
    }
    if (action === "stone_curse") {
      if (this.startStoneCurse()) this.pendingAction = null;
      return;
    }
    this.pendingAction = null;
    this.startWait();
  }

  pickWeightedAction() {
    const weights = { ...this.pattern.actionWeights };
    const maxRepeat = this.pattern.repeatLimit?.sameActionMax ?? Infinity;
    if (this.lastAction && this.sameActionCount >= maxRepeat) {
      weights[this.lastAction] = 0;
    }
    const entries = Object.entries(weights).filter(([, weight]) => weight > 0);
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = Math.random() * total;
    for (const [action, weight] of entries) {
      roll -= weight;
      if (roll <= 0) return action;
    }
    return entries[0]?.[0] ?? "wait";
  }

  rememberAction(action) {
    if (this.lastAction === action) {
      this.sameActionCount += 1;
    } else {
      this.lastAction = action;
      this.sameActionCount = 1;
    }
  }

  startGuardTelegraph() {
    this.actionState = "guardTelegraph";
    this.currentAction = "guard";
    this.interferencePhase = null;
    this.timer = this.pattern.guard.telegraphTime;
    this.setStateFields();
    this.callbacks.onGuardState?.("telegraph");
  }

  startGuard() {
    this.actionState = "guard";
    this.timer = this.pattern.guard.duration;
    this.setStateFields();
    this.callbacks.onGuardState?.("guarding");
  }

  endGuard() {
    this.callbacks.onGuardState?.("attackable");
    this.startCooldown("guard", this.pattern.guard.cooldownAfter);
  }

  startGroundRumble() {
    const definition = interferenceDefinitions.ground_rumble;
    this.actionState = "interference";
    this.currentAction = "ground_rumble";
    this.interferencePhase = "windup";
    this.timer = this.pattern.ground_rumble.windupTime;
    this.setStateFields();
    this.callbacks.onInterferenceActive?.(true);
    this.callbacks.onAnnounce?.(definition.messageTemplate.replace("{enemyName}", this.enemy.name));
    this.callbacks.onGroundRumbleWindup?.(definition);
  }

  startStoneCurse() {
    if (this.callbacks.shouldDeferStoneCurse?.()) {
      this.pendingAction = "stone_curse";
      this.timer = 0.05;
      return false;
    }
    const definition = interferenceDefinitions.stone_curse;
    this.actionState = "interference";
    this.currentAction = "stone_curse";
    this.interferencePhase = "active";
    this.timer = this.pattern.stone_curse?.duration ?? definition.duration;
    this.setStateFields();
    this.callbacks.onInterferenceActive?.(true);
    this.callbacks.onAnnounce?.(definition.messageTemplate.replace("{enemyName}", this.enemy.name));
    this.callbacks.onStoneCurseStart?.(definition);
    return true;
  }

  advanceInterference() {
    if (this.currentAction === "stone_curse") {
      this.callbacks.onStoneCurseTimeout?.();
      this.callbacks.onInterferenceActive?.(false);
      this.startCooldown("stone_curse", this.pattern.stone_curse?.cooldownAfter ?? 1.6);
      return;
    }
    if (this.currentAction !== "ground_rumble") {
      this.callbacks.onInterferenceActive?.(false);
      this.startCooldown(this.currentAction, 1);
      return;
    }
    const definition = interferenceDefinitions.ground_rumble;
    if (this.interferencePhase === "windup") {
      this.interferencePhase = "impact";
      this.timer = this.pattern.ground_rumble.impactTime;
      this.setStateFields();
      this.callbacks.onGroundRumbleImpact?.(definition);
      return;
    }
    if (this.interferencePhase === "impact") {
      this.interferencePhase = "recover";
      this.timer = this.pattern.ground_rumble.recoverTime;
      this.setStateFields();
      return;
    }
    this.callbacks.onInterferenceActive?.(false);
    this.startCooldown("ground_rumble", this.pattern.ground_rumble.cooldownAfter);
  }

  completeCurrentInterference(action) {
    if (this.actionState !== "interference" || this.currentAction !== action) return;
    this.callbacks.onInterferenceActive?.(false);
    this.startCooldown(action, this.pattern[action]?.cooldownAfter ?? 1);
  }

  startStun(duration, cooldownAfter = 1) {
    this.pendingAction = null;
    this.actionState = "stunned";
    this.currentAction = "guard_break";
    this.interferencePhase = null;
    this.timer = duration;
    this.stunCooldownAfter = cooldownAfter;
    this.state.enemyStatus.isStunned = true;
    this.state.enemyStatus.isGuardBroken = true;
    this.state.enemyStatus.stunRemaining = duration;
    this.setStateFields();
    this.callbacks.onInterferenceActive?.(false);
    this.callbacks.onGuardState?.("attackable");
    this.callbacks.onStunStart?.(duration);
  }

  endStun() {
    this.state.enemyStatus.isStunned = false;
    this.state.enemyStatus.isGuardBroken = false;
    this.state.enemyStatus.stunRemaining = 0;
    this.callbacks.onStunEnd?.();
    this.startCooldown("guard_break", this.stunCooldownAfter);
  }

  startWait() {
    this.startCooldown("wait", randomBetween(this.pattern.wait.durationMin, this.pattern.wait.durationMax));
  }

  startCooldown(action, duration) {
    this.actionState = "cooldown";
    this.currentAction = action;
    this.interferencePhase = null;
    this.timer = duration;
    this.setStateFields();
  }

  enterIdle() {
    this.actionState = "idle";
    this.currentAction = null;
    this.interferencePhase = null;
    this.timer = randomBetween(this.pattern.decisionIntervalMin, this.pattern.decisionIntervalMax);
    this.setStateFields();
  }

  setStateFields() {
    this.state.bossActionState = this.actionState;
    this.state.currentBossAction = this.currentAction;
    this.state.interferencePhase = this.interferencePhase;
  }
}
