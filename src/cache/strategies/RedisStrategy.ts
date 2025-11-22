import Redis from 'ioredis';
import { CacheStrategy, CacheStats, CacheConfig } from '../types';

export class RedisStrategy implements CacheStrategy {
  name = 'redis';
  private client: Redis;
  private stats = { hits: 0, misses: 0, total: 0 };
  private config: CacheConfig;

  constructor(config: CacheConfig) {
    this.config = config;
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 50, 2000)
    });

    this.client.on('error', (err) => {
      console.error('Redis error:', err);
    });
  }

  async get(key: string): Promise<any> {
    this.stats.total++;
    try {
      const value = await this.client.get(key);
      
      if (!value) {
        this.stats.misses++;
        return null;
      }

      this.stats.hits++;
      return JSON.parse(value);
    } catch (error) {
      this.stats.misses++;
      return null;
    }
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      const ttlSeconds = ttl || this.config.ttl;
      await this.client.setex(key, ttlSeconds, serialized);
    } catch (error) {
      console.error('Redis set error:', error);
    }
  }

  async delete(key: string): Promise<void> {
    await this.client.del(key);
  }

  async clear(): Promise<void> {
    await this.client.flushdb();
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
      keys: 0
    };
  }
}
