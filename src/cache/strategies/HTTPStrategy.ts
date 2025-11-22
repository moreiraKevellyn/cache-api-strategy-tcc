import { CacheStrategy, CacheStats, CacheConfig } from '../types';

interface CacheItem {
  value: any;
  expiresAt: number;
  etag: string;
}

export class HTTPStrategy implements CacheStrategy {
  name = 'http';
  private cache = new Map<string, CacheItem>();
  private stats = { hits: 0, misses: 0, total: 0 };
  private config: CacheConfig;

  constructor(config: CacheConfig) {
    this.config = config;
  }

  private generateETag(value: any): string {
    return Buffer.from(JSON.stringify(value)).toString('base64').substring(0, 16);
  }

  async get(key: string): Promise<any> {
    this.stats.total++;
    const item = this.cache.get(key);

    if (!item) {
      this.stats.misses++;
      return null;
    }

    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;
    return { value: item.value, etag: item.etag };
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    if (this.cache.size >= this.config.maxSize && !this.cache.has(key)) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    const expiresAt = Date.now() + ((ttl || this.config.ttl) * 1000);
    const etag = this.generateETag(value);

    this.cache.set(key, { value, expiresAt, etag });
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
