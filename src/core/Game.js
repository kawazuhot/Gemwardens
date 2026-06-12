
class Game {
  constructor(root) {
    this.root = root;
    this.input = new InputManager(root, gameConfig);
    this.audio = new AudioManager(gameConfig.audio);
    this.sceneManager = new SceneManager(root, { game: this, input: this.input, audio: this.audio, config: gameConfig });
    this.gameState = "boot";
  }

  start() {
    new ResponsiveScaler(document.getElementById("game-shell"), this.root, gameConfig).start();
    this.installInteractionGuards();
    this.input.start();
    this.sceneManager.go(LoadingScene);
  }

  installAudioUnlock() {
    const unlock = () => this.audio.unlock();
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("touchstart", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true });
  }

  installInteractionGuards() {
    const shell = document.getElementById("game-shell");
    if (!shell) return;
    const preventDefault = (event) => event.preventDefault();
    ["contextmenu", "selectstart", "dragstart"].forEach((type) => {
      shell.addEventListener(type, preventDefault);
    });
    shell.addEventListener("gesturestart", preventDefault);
    this.disableDraggableElements(shell);
  }

  disableDraggableElements(container = this.root) {
    container.querySelectorAll?.("img, a, button").forEach((element) => {
      element.draggable = false;
      element.setAttribute("draggable", "false");
    });
  }

  preloadAssets(onProgress = () => {}) {
    const imagePaths = this.collectImagePaths();
    const audioWeight = Object.keys(gameConfig.audio?.se ?? {}).length;
    const total = imagePaths.length + audioWeight;
    let loaded = 0;
    const failures = [];
    const tick = (asset) => {
      loaded += 1;
      onProgress(total ? loaded / total : 1, { loaded, total, asset, failures });
    };

    const imagePromises = imagePaths.map(
      (path) =>
        new Promise((resolve) => {
          const image = new Image();
          image.decoding = "async";
          image.onload = () => {
            tick({ type: "image", path, ok: true });
            resolve({ type: "image", path, ok: true });
          };
          image.onerror = () => {
            const result = { type: "image", path, ok: false };
            failures.push(result);
            tick(result);
            resolve(result);
          };
          image.src = path;
        }),
    );

    const audioPromise = this.audio.preloadFiles((progress, detail) => {
      if (!detail.total) return;
      const result = detail.result;
      if (result?.ok === false) failures.push({ type: "audio", path: result.src, ok: false });
      tick({ type: "audio", path: result?.src, ok: result?.ok !== false });
    });

    return Promise.allSettled([...imagePromises, audioPromise]).then(() => ({ failures }));
  }

  collectImagePaths() {
    const paths = new Set();
    stageDefinitions.forEach((stage) => {
      [stage.background, stage.farBackground, stage.taskFloor?.image].filter(Boolean).forEach((path) => paths.add(path));
    });
    Object.values(taskDefinitions).forEach((task) => {
      if (task.image) paths.add(task.image);
    });
    Object.values(enemyDefinitions).forEach((enemy) => {
      if (enemy.image) paths.add(enemy.image);
      if (enemy.parts?.basePath) {
        ["head", "body", "leftarm", "rightarm", "guardEffect"].forEach((partName) => {
          if (enemy.parts[partName]) paths.add(`${enemy.parts.basePath}${enemy.parts[partName]}`);
        });
      }
    });
    Object.values(interferenceDefinitions).forEach((definition) => {
      if (definition.image) paths.add(definition.image);
    });
    return Array.from(paths);
  }

  go(SceneClass, params = {}) {
    this.sceneManager.go(SceneClass, params);
  }

  setGameState(state) {
    this.gameState = state;
    this.root.dataset.gameState = state;
  }
}
