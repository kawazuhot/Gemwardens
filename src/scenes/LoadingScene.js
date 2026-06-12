class LoadingScene {
  constructor(context) {
    this.context = context;
    this.root = null;
    this.started = false;
    this.ready = false;
  }

  mount(root) {
    this.context.game.setGameState("loading");
    this.root = root;
    root.className = "game-frame loading-screen";
    root.innerHTML = `
      <section class="loading-panel">
        <p class="eyebrow">Flick Guardian Battle</p>
        <h1>Gemwardens</h1>
        <div class="loading-meter" aria-label="loading progress">
          <div class="loading-meter-fill" data-loading-fill></div>
        </div>
        <p class="loading-status" data-loading-status>読み込み中... 0%</p>
        <button class="primary-button loading-start-button pressable-ui" type="button" disabled>
          <span>読み込み中</span>
          <small>PLEASE WAIT</small>
        </button>
      </section>
    `;
    this.fill = root.querySelector("[data-loading-fill]");
    this.status = root.querySelector("[data-loading-status]");
    this.button = root.querySelector("button");
    root.addEventListener("pointerdown", (event) => this.handleStart(event));
    this.load();
  }

  load() {
    this.context.game
      .preloadAssets((progress) => this.updateProgress(progress))
      .then(({ failures }) => {
        this.ready = true;
        this.context.game.setGameState("ready");
        const hasFailures = failures.length > 0;
        this.updateProgress(1);
        this.status.textContent = hasFailures
          ? "一部素材の読み込みに失敗しました。タップで開始できます。"
          : "読み込み完了。画面をタップして開始";
        this.button.disabled = false;
        this.button.innerHTML = "<span>TAP TO START</span><small>画面をタップして開始</small>";
        this.root.classList.add("loading-ready");
      })
      .catch(() => {
        this.ready = true;
        this.context.game.setGameState("ready");
        this.status.textContent = "読み込みに問題が発生しました。タップで再試行できます。";
        this.button.disabled = false;
        this.button.innerHTML = "<span>RETRY</span><small>もう一度読み込む</small>";
        this.root.classList.add("loading-error");
      });
  }

  updateProgress(progress) {
    const percent = Math.max(0, Math.min(100, Math.round(progress * 100)));
    this.fill.style.width = `${percent}%`;
    if (!this.ready) this.status.textContent = `読み込み中... ${percent}%`;
  }

  handleStart(event) {
    event.preventDefault();
    if (!this.ready || this.started || this.button.disabled) return;
    if (this.root.classList.contains("loading-error")) {
      this.started = false;
      this.ready = false;
      this.context.game.setGameState("loading");
      this.root.classList.remove("loading-error");
      this.button.disabled = true;
      this.button.innerHTML = "<span>読み込み中</span><small>PLEASE WAIT</small>";
      this.updateProgress(0);
      this.load();
      return;
    }
    this.started = true;
    this.button.disabled = true;
    this.button.classList.add("is-pressing");
    this.status.textContent = "音声を準備中...";
    Promise.race([
      this.context.audio.unlock(),
      new Promise((resolve) => window.setTimeout(resolve, 900)),
    ]).finally(() => {
      this.context.game.setGameState("title");
      this.context.game.go(TitleScene);
    });
  }
}
