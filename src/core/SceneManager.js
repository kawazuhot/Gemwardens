class SceneManager {
  constructor(root, context) {
    this.root = root;
    this.context = context;
    this.scene = null;
  }

  go(SceneClass, params = {}) {
    this.scene?.destroy?.();
    this.root.replaceChildren();
    this.scene = new SceneClass(this.context, params);
    this.scene.mount(this.root);
  }
}
