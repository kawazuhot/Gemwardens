class Gauge {
  constructor(root, max) {
    this.max = max;
    this.fill = root.querySelector("[data-gauge-fill]");
    this.text = root.querySelector("[data-gauge-text]");
  }

  update(value, ready) {
    this.fill.style.width = `${Math.min(100, (value / this.max) * 100)}%`;
    this.text.textContent = ready ? "MAX" : `${value} / ${this.max}`;
  }
}
