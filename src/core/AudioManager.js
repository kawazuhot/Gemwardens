class AudioManager {
  constructor(config = {}) {
    this.config = config;
    this.sounds = {};
    this.unlocked = false;
    this.load();
  }

  load() {
    const se = this.config.se ?? {};
    Object.entries(se).forEach(([id, src]) => {
      const audio = new Audio(src);
      audio.preload = "auto";
      this.sounds[id] = audio;
    });
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    Object.values(this.sounds).forEach((audio) => {
      audio.load();
    });
  }

  play(id, volume = 1) {
    const source = this.sounds[id];
    if (!source || !this.unlocked) return;
    const audio = source.cloneNode();
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.play().catch(() => {});
  }
}
