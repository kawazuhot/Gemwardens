
class Game {
  constructor(root) {
    this.root = root;
    this.input = new InputManager(root, gameConfig);
    this.audio = new AudioManager(gameConfig.audio);
    this.sceneManager = new SceneManager(root, { game: this, input: this.input, audio: this.audio, config: gameConfig });
  }

  start() {
    new ResponsiveScaler(document.getElementById("game-shell"), this.root, gameConfig).start();
    this.installAudioUnlock();
    this.preloadImages();
    this.input.start();
    this.sceneManager.go(TitleScene);
  }

  installAudioUnlock() {
    const unlock = () => this.audio.unlock();
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("touchstart", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true });
  }

  preloadImages() {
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
    paths.forEach((path) => {
      const image = new Image();
      image.decoding = "async";
      image.src = path;
    });
  }

  go(SceneClass, params = {}) {
    this.sceneManager.go(SceneClass, params);
  }
}
