export class AssetLoader {
  constructor() {
    this.cache = new Map();
    this.failed = new Set();
  }

  /**
   * İleride Three.js / Babylon GLTFLoader bağlamak için hazır kanca.
   * Şimdilik URL boşsa veya yüklenemezse null döner; çağıran katman fallback kullanır.
   */
  async loadModel(key, url) {
    if (!url) return null;
    if (this.cache.has(key)) return this.cache.get(key);
    if (this.failed.has(key)) return null;

    try {
      const res = await fetch(url, { method: "HEAD" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const record = { key, url, loadedAt: Date.now() };
      this.cache.set(key, record);
      return record;
    } catch {
      this.failed.add(key);
      return null;
    }
  }

  hasModel(key) {
    return this.cache.has(key);
  }
}
