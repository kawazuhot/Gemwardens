
class TitleScene {
  constructor(context) {
    this.context = context;
  }

  mount(root) {
    root.className = "game-frame title-screen";
    root.innerHTML = `
      <section class="menu-panel">
        <p class="eyebrow">Solo Boss Flick Game</p>
        <h1>Flick Guardian<br />Battle</h1>
        <p class="lead">矢印を見てフリック！<br />敵がガードしたら止まれ！<br />90秒以内にボスを倒せ！</p>
        <button class="primary-button title-start-button pressable-ui" type="button">
          <span>討伐開始</span>
          <small>BATTLE START</small>
        </button>
      </section>
    `;
    root.querySelector("button").addEventListener("click", (event) => {
      const button = event.currentTarget;
      if (button.disabled) return;
      button.disabled = true;
      button.classList.add("is-pressing");
      this.context.audio.unlock();
      this.context.audio.play("slashSmall", 0.34);
      window.setTimeout(() => this.context.game.go(StageSelectScene), 130);
    });
  }
}
