class ResponsiveScaler {
  constructor(shell, frame, config) {
    this.shell = shell;
    this.frame = frame;
    this.config = config;
    this.resize = this.resize.bind(this);
  }

  start() {
    this.frame.style.width = `${this.config.screenWidth}px`;
    this.frame.style.height = `${this.config.screenHeight}px`;
    window.addEventListener("resize", this.resize);
    this.resize();
  }

  resize() {
    const scale = Math.min(
      window.innerWidth / this.config.screenWidth,
      window.innerHeight / this.config.screenHeight,
    );
    this.frame.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }
}
