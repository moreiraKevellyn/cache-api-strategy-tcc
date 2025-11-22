import pool from '../database/connection';
import { Product } from '../cache/types';

export class ProductModel {
  static async findAll(limit: number = 100): Promise<Product[]> {
    const result = await pool.query(
      'SELECT * FROM products ORDER BY id LIMIT $1',
      [limit]
    );
    return result.rows;
  }

  static async findById(id: number): Promise<Product | null> {
    const result = await pool.query(
      'SELECT * FROM products WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByCategory(category: string, limit: number = 50): Promise<Product[]> {
    const result = await pool.query(
      'SELECT * FROM products WHERE category = $1 ORDER BY id LIMIT $2',
      [category, limit]
    );
    return result.rows;
  }

  static async findTopExpensive(limit: number = 10): Promise<Product[]> {
    const result = await pool.query(
      'SELECT * FROM products ORDER BY price DESC LIMIT $1',
      [limit]
    );
    return result.rows;
  }

  static async count(): Promise<number> {
    const result = await pool.query('SELECT COUNT(*) FROM products');
    return parseInt(result.rows[0].count);
  }
}
