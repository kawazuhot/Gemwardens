class Gauge {
  constructor(root, max) {
    this.max = max;
    this.fill = root.querySelector("[data-gauge-fill]");
    this.text = root.querySelector("[data-gauge-text]");
    this.lastWidth = null;
    this.lastText = "";
  }

  update(value, ready) {
    const width = `${Math.min(100, (value / this.max) * 100).toFixed(2)}%`;
    const text = ready ? "MAX" : `${value} / ${this.max}`;
    if (width !== this.lastWidth) {
      this.fill.style.width = width;
      this.lastWidth = width;
    }
    if (text !== this.lastText) {
      this.text.textContent = text;
      this.lastText = text;
    }
  }
}
