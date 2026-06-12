class BattleState {
  constructor(stage, enemy) {
    this.stageId = stage.id;
    this.enemyId = enemy.id;
    this.timeRemaining = stage.duration;
    this.enemyHp = enemy.hp;
    this.enemyMaxHp = enemy.hp;
    this.combo = 0;
    this.maxCombo = 0;
    this.specialGauge = 0;
    this.isSpecialReady = false;
    this.guardState = "attackable";
    this.guardHitCount = 0;
    this.totalDamage = 0;
    this.activeInterferences = [];
    this.activeTaskBlocker = null;
    this.activeBuffs = [];
    this.comboBoostStats = {
      activations: 0,
      taskSuccesses: 0,
      extraHits: 0,
    };
    this.enemyStatus = {
      isStunned: false,
      stunRemaining: 0,
      isGuardBroken: false,
    };
    this.bossActionState = "idle";
    this.currentBossAction = null;
    this.interferencePhase = null;
    this.battlePhase = "intro";
    this.isBattleEnding = false;
    this.isBattleEnded = false;
  }

  addDamage(amount) {
    const damage = Math.max(0, Math.min(this.enemyHp, amount));
    this.enemyHp -= damage;
    this.totalDamage += damage;
    return damage;
  }

  addCombo() {
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
  }

  breakCombo() {
    this.combo = 0;
  }

  addGauge(value, max) {
    if (this.isSpecialReady) return;
    this.specialGauge = Math.min(max, this.specialGauge + value);
    this.isSpecialReady = this.specialGauge >= max;
  }

  resetGauge() {
    this.specialGauge = 0;
    this.isSpecialReady = false;
  }
}
