import { LRUCache } from 'lru-cache';
import { CacheStrategy, CacheStats, CacheConfig } from '../types';

export class LRUStrategy implements CacheStrategy {
  name = 'lru';
  private cache: LRUCache<string, any>;
  private stats = { hits: 0, misses: 0, total: 0 };
  private config: CacheConfig;

  constructor(config: CacheConfig) {
    this.config = config;
    this.cache = new LRUCache({
      max: config.maxSize,
      ttl: config.ttl * 1000, // converter para ms
      updateAgeOnGet: true,
      updateAgeOnHas: false
    });
  }

  async get(key: string): Promise<any> {
    this.stats.total++;
    const value = this.cache.get(key);

    if (value === undefined) {
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;
    return value;
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    const options = ttl ? { ttl: ttl * 1000 } : undefined;
    this.cache.set(key, value, options);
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
