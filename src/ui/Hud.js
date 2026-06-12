
class Hud {
  constructor(root, config) {
    this.root = root;
    this.time = root.querySelector("[data-time]");
    this.combo = root.querySelector("[data-combo]");
    this.enemyName = root.querySelector("[data-enemy-name]");
    this.hpBar = new HpBar(root);
    this.gauge = new Gauge(root, config.specialGaugeMax);
    this.lastTime = "";
    this.lastCombo = null;
  }

  setEnemy(name) {
    this.enemyName.textContent = name;
  }

  update(state) {
    const time = Math.max(0, state.timeRemaining).toFixed(1);
    if (time !== this.lastTime) {
      this.time.textContent = time;
      this.lastTime = time;
    }
    if (state.combo !== this.lastCombo) {
      this.combo.textContent = state.combo;
      this.lastCombo = state.combo;
    }
    this.hpBar.update(state.enemyHp, state.enemyMaxHp);
    this.gauge.update(state.specialGauge, state.isSpecialReady);
  }
}
