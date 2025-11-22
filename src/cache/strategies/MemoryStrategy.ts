import { CacheStrategy, CacheStats, CacheConfig } from '../types';

interface CacheItem {
  value: any;
  expiresAt?: number;
}

export class MemoryStrategy implements CacheStrategy {
  name = 'memory';
  private cache = new Map<string, CacheItem>();
  private stats = { hits: 0, misses: 0, total: 0 };
  private config: CacheConfig;

  constructor(config: CacheConfig) {
    this.config = config;
  }

  async get(key: string): Promise<any> {
    this.stats.total++;
    const item = this.cache.get(key);

    if (!item) {
      this.stats.misses++;
      return null;
    }

    if (item.expiresAt && Date.now() > item.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;
    return item.value;
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    if (this.cache.size >= this.config.maxSize && !this.cache.has(key)) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    const expiresAt = ttl 
      ? Date.now() + (ttl * 1000)
      : Date.now() + (this.config.ttl * 1000);

    this.cache.set(key, { value, expiresAt });
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key);
  }

  async clear(): Promise<void> {
    this.cache.clear();
    this.stats = { hits: 0, misses: 0, total: 0 };
  }

  getStats(): CacheStats {
    const hitRate = this.stats.total > 0
      ? ((this.stats.hits / this.stats.total) * 100).toFixed(2)
      : '0.00';

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate,
      total: this.stats.total,
      keys: this.cache.size,
      maxSize: this.config.maxSize
    };
  }
}
