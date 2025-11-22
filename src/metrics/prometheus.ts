import { Request, Response } from 'express';
import { CacheManager } from '../cache/CacheManager';

let totalRequests = 0;
let requestDurations: number[] = [];

export function trackRequest(duration: number) {
  totalRequests++;
  requestDurations.push(duration);
  
  // Manter apenas últimas 1000 medições
  if (requestDurations.length > 1000) {
    requestDurations.shift();
  }
}

export function createMetricsEndpoint(cacheManager: CacheManager) {
  return (req: Request, res: Response) => {
    const stats = cacheManager.getAllStats();
    
    let metrics = '';
    
    // Cache Hits
    metrics += '# HELP cache_hits_total Total number of cache hits\n';
    metrics += '# TYPE cache_hits_total counter\n';
    Object.keys(stats).forEach(key => {
      if (key !== 'currentStrategy' && stats[key].hits !== undefined) {
        metrics += `cache_hits_total{strategy="${key}"} ${stats[key].hits}\n`;
      }
    });
    
    // Cache Misses
    metrics += '\n# HELP cache_misses_total Total number of cache misses\n';
    metrics += '# TYPE cache_misses_total counter\n';
    Object.keys(stats).forEach(key => {
      if (key !== 'currentStrategy' && stats[key].misses !== undefined) {
        metrics += `cache_misses_total{strategy="${key}"} ${stats[key].misses}\n`;
      }
    });
    
    // Hit Rate
    metrics += '\n# HELP cache_hit_rate_percent Current cache hit rate percentage\n';
    metrics += '# TYPE cache_hit_rate_percent gauge\n';
    Object.keys(stats).forEach(key => {
      if (key !== 'currentStrategy' && stats[key].hitRate !== undefined) {
        metrics += `cache_hit_rate_percent{strategy="${key}"} ${parseFloat(stats[key].hitRate)}\n`;
      }
    });
    
    // Total Requests
    metrics += '\n# HELP http_requests_total Total HTTP requests\n';
    metrics += '# TYPE http_requests_total counter\n';
    metrics += `http_requests_total ${totalRequests}\n`;
    
    // Request Duration (average)
    if (requestDurations.length > 0) {
      const avgDuration = requestDurations.reduce((a, b) => a + b, 0) / requestDurations.length;
      metrics += '\n# HELP http_request_duration_seconds Average request duration\n';
      metrics += '# TYPE http_request_duration_seconds gauge\n';
      metrics += `http_request_duration_seconds ${avgDuration / 1000}\n`;
    }
    
    // Cache Keys
    metrics += '\n# HELP cache_keys_count Number of keys in cache\n';
    metrics += '# TYPE cache_keys_count gauge\n';
    Object.keys(stats).forEach(key => {
      if (key !== 'currentStrategy' && stats[key].keys !== undefined) {
        metrics += `cache_keys_count{strategy="${key}"} ${stats[key].keys}\n`;
      }
    });
    
    res.set('Content-Type', 'text/plain');
    res.send(metrics);
  };
}
