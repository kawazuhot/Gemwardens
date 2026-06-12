
class Game {
  constructor(root) {
    this.root = root;
    this.input = new InputManager(root, gameConfig);
    this.audio = new AudioManager(gameConfig.audio);
    this.sceneManager = new SceneManager(root, { game: this, input: this.input, audio: this.audio, config: gameConfig });
  }

  start() {
    new ResponsiveScaler(document.getElementById("game-shell"), this.root, gameConfig).start();
    this.input.start();
    this.sceneManager.go(TitleScene);
  }

  go(SceneClass, params = {}) {
    this.sceneManager.go(SceneClass, params);
  }
}
