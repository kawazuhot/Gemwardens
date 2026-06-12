
class Hud {
  constructor(root, config) {
    this.root = root;
    this.time = root.querySelector("[data-time]");
    this.combo = root.querySelector("[data-combo]");
    this.enemyName = root.querySelector("[data-enemy-name]");
    this.hpBar = new HpBar(root);
    this.gauge = new Gauge(root, config.specialGaugeMax);
  }

  setEnemy(name) {
    this.enemyName.textContent = name;
  }

  update(state) {
    this.time.textContent = Math.max(0, state.timeRemaining).toFixed(1);
    this.combo.textContent = state.combo;
    this.hpBar.update(state.enemyHp, state.enemyMaxHp);
    this.gauge.update(state.specialGauge, state.isSpecialReady);
  }
}
