class HpBar {
  constructor(root) {
    this.fill = root.querySelector("[data-hp-fill]");
    this.text = root.querySelector("[data-hp-text]");
  }

  update(current, max) {
    this.fill.style.width = `${Math.max(0, (current / max) * 100)}%`;
    this.text.textContent = `${Math.ceil(current)} / ${max}`;
  }
}
