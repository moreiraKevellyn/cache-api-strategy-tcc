import { Router, Request, Response } from 'express';
import { CacheManager } from '../cache/CacheManager';
import { ProductModel } from '../models/Product';

export function createProductRoutes(cacheManager: CacheManager): Router {
  const router = Router();

  router.get('/', async (req: Request, res: Response) => {
    const cacheKey = 'products:all';
    
    try {
      let products = await cacheManager.get(cacheKey);

      if (products) {
        console.log('✅ Cache HIT:', cacheKey);
        return res.json(products);
      }

      console.log('❌ Cache MISS:', cacheKey);
      products = await ProductModel.findAll(100);
      await cacheManager.set(cacheKey, products);

      res.json(products);
    } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/:id', async (req: Request, res: Response) => {
    const id = parseInt(req.params.id);
    const cacheKey = `product:${id}`;

    try {
      let product = await cacheManager.get(cacheKey);

      if (product) {
        console.log('✅ Cache HIT:', cacheKey);
        return res.json(product);
      }

      console.log('❌ Cache MISS:', cacheKey);
      product = await ProductModel.findById(id);

      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      await cacheManager.set(cacheKey, product);
      res.json(product);
    } catch (error) {
      console.error('Error fetching product:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/category/:category', async (req: Request, res: Response) => {
    const category = req.params.category;
    const cacheKey = `products:category:${category}`;

    try {
      let products = await cacheManager.get(cacheKey);

      if (products) {
        console.log('✅ Cache HIT:', cacheKey);
        return res.json(products);
      }

      console.log('❌ Cache MISS:', cacheKey);
      products = await ProductModel.findByCategory(category, 50);
      await cacheManager.set(cacheKey, products);

      res.json(products);
    } catch (error) {
      console.error('Error fetching products by category:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return router;
}
