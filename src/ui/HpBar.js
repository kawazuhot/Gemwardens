class HpBar {
  constructor(root) {
    this.fill = root.querySelector("[data-hp-fill]");
    this.text = root.querySelector("[data-hp-text]");
    this.lastWidth = null;
    this.lastText = "";
  }

  update(current, max) {
    const width = `${Math.max(0, (current / max) * 100).toFixed(2)}%`;
    const text = `${Math.ceil(current)} / ${max}`;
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
