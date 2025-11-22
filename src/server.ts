import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { CacheManager } from './cache/CacheManager';
import { CacheStrategyType } from './cache/types';
import { createProductRoutes } from './routes/products';
import { createMetricsEndpoint, trackRequest } from './metrics/prometheus';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const cacheConfig = {
  maxSize: parseInt(process.env.CACHE_MAX_SIZE || '50'),
  ttl: parseInt(process.env.CACHE_TTL_SECONDS || '300')
};

const cacheManager = new CacheManager(cacheConfig);

app.use(cors());
app.use(express.json());

// Logging e tracking middleware
app.use((req: Request, res: Response, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    trackRequest(duration);
    console.log(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
  });
  next();
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'ok', 
    strategy: cacheManager.getCurrentStrategy(),
    timestamp: new Date().toISOString()
  });
});

app.post('/cache/strategy', (req: Request, res: Response) => {
  const { strategy } = req.body;
  
  if (!Object.values(CacheStrategyType).includes(strategy)) {
    return res.status(400).json({ 
      error: 'Invalid strategy',
      validStrategies: Object.values(CacheStrategyType)
    });
  }

  cacheManager.setStrategy(strategy as CacheStrategyType);
  res.json({ 
    message: 'Strategy updated',
    currentStrategy: cacheManager.getCurrentStrategy()
  });
});

app.get('/cache/stats', (req: Request, res: Response) => {
  res.json(cacheManager.getAllStats());
});

app.delete('/cache', async (req: Request, res: Response) => {
  await cacheManager.clear();
  res.json({ message: 'Cache cleared' });
});

app.get('/metrics', createMetricsEndpoint(cacheManager));

app.use('/products', createProductRoutes(cacheManager));

app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err: Error, req: Request, res: Response, next: any) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════╗
  ║  Cache Strategy API v2.0              ║
  ║  TCC - Kevellyn                       ║
  ╠═══════════════════════════════════════╣
  ║  Server: http://localhost:${PORT}       ║
  ║  Health: http://localhost:${PORT}/health║
  ║  Metrics: http://localhost:${PORT}/metrics║
  ║  Strategy: ${cacheManager.getCurrentStrategy().padEnd(20)} ║
  ║  Cache Size: ${cacheConfig.maxSize} items              ║
  ║  TTL: ${cacheConfig.ttl} seconds                ║
  ╚═══════════════════════════════════════╝
  `);
});

export default app;
