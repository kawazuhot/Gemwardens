class AudioManager {
  constructor(config = {}) {
    this.config = config;
    this.sources = {};
    this.htmlPools = {};
    this.indices = {};
    this.buffers = {};
    this.loading = {};
    this.context = null;
    this.unlocked = false;
    this.load();
  }

  load() {
    const se = this.config.se ?? {};
    const poolSize = this.config.poolSize ?? 3;
    Object.entries(se).forEach(([id, entry]) => {
      const src = this.pickSource(entry);
      const size = this.config.poolSizes?.[id] ?? poolSize;
      this.sources[id] = src;
      this.htmlPools[id] = Array.from({ length: size }, () => this.createAudio(src));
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
    Object.keys(this.sources).forEach((id) => this.loadBuffer(id));
  }

  resumeContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!this.context) this.context = new AudioContextClass();
    if (this.context.state === "suspended") {
      this.context.resume().catch(() => {});
    }
  }

  loadBuffer(id) {
    if (!this.context || this.buffers[id] !== undefined || this.loading[id]) return;
    const src = this.sources[id];
    this.loading[id] = fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(`Audio load failed: ${src}`);
        return response.arrayBuffer();
      })
      .then((data) => this.context.decodeAudioData(data))
      .then((buffer) => {
        this.buffers[id] = buffer;
      })
      .catch(() => {
        this.buffers[id] = null;
      })
      .finally(() => {
        this.loading[id] = null;
      });
  }

  play(id, volume = 1) {
    if (!this.unlocked) return;
    this.resumeContext();
    if (this.buffers[id] && this.context) {
      this.playBuffer(id, volume);
      return;
    }
    if (this.buffers[id] === undefined && !this.loading[id]) this.loadBuffer(id);
    this.playHtmlAudio(id, volume);
  }

  playBuffer(id, volume) {
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = this.buffers[id];
    gain.gain.value = Math.max(0, Math.min(1, volume));
    source.connect(gain);
    gain.connect(this.context.destination);
    source.start(0);
  }

  playHtmlAudio(id, volume) {
    const pool = this.htmlPools[id];
    if (!pool) return;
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
