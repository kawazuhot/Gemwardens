
class SkillController {
  constructor(stage, state, callbacks) {
    this.stage = stage;
    this.state = state;
    this.callbacks = callbacks;
    this.candidates = [];
  }

  prepareCandidates() {
    this.candidates = pickMany(this.stage.skillPool, 2).map((id) => skillDefinitions[id]);
    return this.candidates;
  }

  tryActivate(side) {
    if (!this.state.isSpecialReady) return false;
    const index = side === "left" ? 0 : 1;
    const skill = this.candidates[index];
    if (!skill) return false;
    if (skill.type === "guardBreak") {
      if (!this.callbacks.canGuardBreak?.()) {
        this.callbacks.announce("ガード中のみ！");
        return false;
      }
      this.callbacks.guardBreak(skill);
      this.state.resetGauge();
      this.callbacks.announce(skill.name);
      this.candidates = [];
      return true;
    }
    if (this.state.guardState === "guarding") return false;
    if (skill.type === "addTime") {
      this.state.timeRemaining += skill.value;
    }
    if (skill.type === "damage") {
      this.callbacks.damage(skill.value, true);
    }
    if (skill.type === "multiHitBoost") {
      this.state.comboBoostStats.activations += 1;
      this.state.activeBuffs = this.state.activeBuffs.filter((buff) => buff.id !== skill.id);
      this.state.activeBuffs.push({
        id: skill.id,
        type: skill.type,
        hitCount: skill.hitCount,
        damagePerHitMultiplier: skill.damagePerHitMultiplier,
        remaining: skill.duration,
      });
    }
    this.state.resetGauge();
    this.callbacks.announce(skill.name);
    this.candidates = [];
    return true;
  }

  update(dt) {
    this.state.activeBuffs.forEach((buff) => {
      buff.remaining -= dt;
    });
    this.state.activeBuffs = this.state.activeBuffs.filter((buff) => buff.remaining > 0);
  }

  getMultiHitBoost() {
    return this.state.activeBuffs.find((buff) => buff.type === "multiHitBoost") ?? null;
  }
}
