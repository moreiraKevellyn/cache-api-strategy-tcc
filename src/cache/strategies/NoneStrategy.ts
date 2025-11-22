import { CacheStrategy, CacheStats } from '../types';

export class NoneStrategy implements CacheStrategy {
  name = 'none';
  private stats = { hits: 0, misses: 0, total: 0 };

  async get(key: string): Promise<any> {
    this.stats.misses++;
    this.stats.total++;
    return null;
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    // Não faz nada - sem cache
  }

  async delete(key: string): Promise<void> {
    // Não faz nada
  }

  async clear(): Promise<void> {
    // Não faz nada
  }

  getStats(): CacheStats {
    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: '0.00',
      total: this.stats.total,
      keys: 0
    };
  }
}
