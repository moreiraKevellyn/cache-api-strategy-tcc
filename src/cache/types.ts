export interface CacheStrategy {
  name: string;
  get(key: string): Promise<any>;
  set(key: string, value: any, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  getStats(): CacheStats;
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: string;
  total: number;
  keys: number;
  maxSize?: number;
  memoryUsed?: number;
}

export interface CacheConfig {
  maxSize: number;
  ttl: number; // em segundos
}

export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  description: string;
  metadata?: any;
  created_at?: Date;
}

export enum CacheStrategyType {
  NONE = 'none',
  MEMORY = 'memory',
  LRU = 'lru',
  REDIS = 'redis',
  HTTP = 'http'
}
