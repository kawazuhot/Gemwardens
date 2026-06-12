class AudioManager {
  constructor(config = {}) {
    this.config = config;
    this.sources = {};
    this.htmlPools = {};
    this.indices = {};
    this.buffers = {};
    this.audioData = {};
    this.loading = {};
    this.preloadTimers = [];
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
    if (this.unlocked) return Promise.resolve();
    this.unlocked = true;
    this.resumeContext();
    const primePromise = this.primeHtmlAudio();
    Object.keys(this.sources).forEach((id, index) => {
      const timer = window.setTimeout(() => this.loadBuffer(id), index * 90);
      this.preloadTimers.push(timer);
    });
    return primePromise;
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
    const dataPromise = this.audioData[id]
      ? Promise.resolve(this.audioData[id].slice(0))
      : fetch(src).then((response) => {
          if (!response.ok) throw new Error(`Audio load failed: ${src}`);
          return response.arrayBuffer();
        });
    this.loading[id] = dataPromise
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

  preloadFiles(onProgress = () => {}) {
    const entries = Object.entries(this.sources);
    if (!entries.length) {
      onProgress(1, { loaded: 0, total: 0 });
      return Promise.resolve([]);
    }
    let loaded = 0;
    const total = entries.length;
    const mark = (result) => {
      loaded += 1;
      onProgress(loaded / total, { loaded, total, result });
      return result;
    };
    return Promise.allSettled(
      entries.map(([id, src]) =>
        fetch(src)
          .then((response) => {
            if (!response.ok) throw new Error(`Audio preload failed: ${src}`);
            return response.arrayBuffer();
          })
          .then((data) => {
            this.audioData[id] = data;
            return { id, src, ok: true };
          })
          .then(mark, (error) => mark({ id, src, ok: false, error })),
      ),
    );
  }

  primeHtmlAudio() {
    const attempts = Object.values(this.htmlPools)
      .map((pool) => pool[0])
      .filter(Boolean)
      .map((audio) => {
        audio.muted = true;
        audio.volume = 0;
        const promise = audio.play();
        if (!promise?.then) return Promise.resolve();
        return promise
          .then(() => {
            audio.pause();
            audio.currentTime = 0;
            audio.muted = false;
          })
          .catch(() => {
            audio.muted = false;
          });
      });
    return Promise.allSettled(attempts);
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
