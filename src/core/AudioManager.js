class AudioManager {
  constructor(config = {}) {
    this.config = config;
    this.sounds = {};
    this.indices = {};
    this.context = null;
    this.unlocked = false;
    this.load();
  }

  load() {
    const se = this.config.se ?? {};
    const poolSize = this.config.poolSize ?? 5;
    Object.entries(se).forEach(([id, entry]) => {
      const src = this.pickSource(entry);
      const size = this.config.poolSizes?.[id] ?? poolSize;
      this.sounds[id] = Array.from({ length: size }, () => this.createAudio(src));
      this.indices[id] = 0;
    });
  }

  pickSource(entry) {
    if (typeof entry === "string") return entry;
    const probe = document.createElement("audio");
    if (entry.ogg && probe.canPlayType("audio/ogg; codecs=vorbis")) return entry.ogg;
    return entry.mp3 ?? entry.src;
  }

  createAudio(src) {
    const audio = new Audio(src);
    audio.preload = "auto";
    audio.playsInline = true;
    audio.load();
    return audio;
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    this.resumeContext();
    Object.values(this.sounds).flat().forEach((audio) => this.primeAudio(audio));
  }

  resumeContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!this.context) this.context = new AudioContextClass();
    if (this.context.state === "suspended") {
      this.context.resume().catch(() => {});
    }
  }

  primeAudio(audio) {
    audio.load();
    const previousMuted = audio.muted;
    audio.muted = true;
    audio.currentTime = 0;
    const promise = audio.play();
    if (promise) {
      promise
        .then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = previousMuted;
        })
        .catch(() => {
          audio.muted = previousMuted;
        });
    } else {
      audio.muted = previousMuted;
    }
  }

  play(id, volume = 1) {
    const pool = this.sounds[id];
    if (!pool || !this.unlocked) return;
    const index = this.indices[id] % pool.length;
    this.indices[id] = (index + 1) % pool.length;
    const audio = pool[index];
    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.play().catch(() => {});
  }
}
