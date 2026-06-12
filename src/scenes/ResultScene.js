
class ResultScene {
  constructor(context, params) {
    this.context = context;
    this.params = params;
  }

  mount(root) {
    this.context.game.setGameState("result");
    const { result, stageId, state } = this.params;
    root.className = `game-frame result-screen ${result}`;
    const isClear = result === "clear";
    root.innerHTML = `
      <section class="menu-panel">
        <p class="eyebrow">${isClear ? "Victory" : "Defeat"}</p>
        <h1>${isClear ? "CLEAR!" : "TIME UP"}</h1>
        <dl class="result-stats">
          <div><dt>${isClear ? "残り時間" : "与えたダメージ"}</dt><dd>${isClear ? state.timeRemaining.toFixed(1) + "秒" : state.totalDamage}</dd></div>
          <div><dt>最大コンボ</dt><dd>${state.maxCombo}</dd></div>
          <div><dt>ガードに攻撃した回数</dt><dd>${state.guardHitCount}</dd></div>
        </dl>
        <button class="primary-button pressable-ui" data-action="retry" type="button">リトライ</button>
        <button class="ghost-button pressable-ui" data-action="title" type="button">タイトルへ戻る</button>
      </section>
    `;
    root.querySelector('[data-action="retry"]').addEventListener("click", (event) => {
      const button = event.currentTarget;
      if (button.disabled) return;
      button.disabled = true;
      button.classList.add("is-pressing");
      this.context.audio.play("slashSmall", 0.34);
      window.setTimeout(() => this.context.game.go(BattleScene, { stageId }), 130);
    });
    root.querySelector('[data-action="title"]').addEventListener("click", (event) => {
      const button = event.currentTarget;
      if (button.disabled) return;
      button.disabled = true;
      button.classList.add("is-pressing");
      this.context.audio.play("slashSmall", 0.28);
      window.setTimeout(() => this.context.game.go(TitleScene), 130);
    });
  }
}
