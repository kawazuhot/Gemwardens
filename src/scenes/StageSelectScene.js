
class StageSelectScene {
  constructor(context) {
    this.context = context;
  }

  mount(root) {
    root.className = "game-frame stage-screen";
    const stages = stageDefinitions
      .map(
        (stage) => `
          <article class="stage-row">
            <div>
              <h2>${stage.name}</h2>
              <p>${stage.description}</p>
            </div>
            <button class="primary-button pressable-ui" data-stage-id="${stage.id}" type="button">開始</button>
          </article>
        `,
      )
      .join("");
    root.innerHTML = `
      <section class="scene-header">
        <p class="eyebrow">Stage Select</p>
        <h1>討伐する遺跡</h1>
      </section>
      <section class="stage-list">${stages}</section>
    `;
    root.querySelectorAll("[data-stage-id]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.disabled) return;
        button.disabled = true;
        button.classList.add("is-pressing");
        this.context.audio.unlock();
        this.context.audio.play("slashSmall", 0.34);
        window.setTimeout(() => this.context.game.go(BattleScene, { stageId: button.dataset.stageId }), 130);
      });
    });
  }
}
