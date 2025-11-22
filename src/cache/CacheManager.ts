import { CacheStrategy, CacheConfig, CacheStrategyType } from './types';
import { NoneStrategy } from './strategies/NoneStrategy';
import { MemoryStrategy } from './strategies/MemoryStrategy';
import { LRUStrategy } from './strategies/LRUStrategy';
import { RedisStrategy } from './strategies/RedisStrategy';
import { HTTPStrategy } from './strategies/HTTPStrategy';

export class CacheManager {
  private strategies: Map<string, CacheStrategy>;
  private currentStrategy: CacheStrategy;

  constructor(config: CacheConfig) {
    this.strategies = new Map();
    this.strategies.set(CacheStrategyType.NONE, new NoneStrategy());
    this.strategies.set(CacheStrategyType.MEMORY, new MemoryStrategy(config));
    this.strategies.set(CacheStrategyType.LRU, new LRUStrategy(config));
    this.strategies.set(CacheStrategyType.REDIS, new RedisStrategy(config));
    this.strategies.set(CacheStrategyType.HTTP, new HTTPStrategy(config));

    this.currentStrategy = this.strategies.get(CacheStrategyType.NONE)!;
  }

  setStrategy(type: CacheStrategyType): void {
    const strategy = this.strategies.get(type);
    if (!strategy) {
      throw new Error(`Strategy ${type} not found`);
    }
    this.currentStrategy = strategy;
  }

  getCurrentStrategy(): string {
    return this.currentStrategy.name;
  }

  async get(key: string): Promise<any> {
    return this.currentStrategy.get(key);
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    return this.currentStrategy.set(key, value, ttl);
  }

  async delete(key: string): Promise<void> {
    return this.currentStrategy.delete(key);
  }

  async clear(): Promise<void> {
    return this.currentStrategy.clear();
  }

  getStats(): any {
    return this.currentStrategy.getStats();
  }

  getAllStats(): any {
    const stats: any = {
      currentStrategy: this.currentStrategy.name
    };

    this.strategies.forEach((strategy, type) => {
      stats[type] = strategy.getStats();
    });

    return stats;
  }
}
