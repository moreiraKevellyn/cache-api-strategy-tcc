import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432'),
  user: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
  database: process.env.DATABASE_NAME || 'cache_api_db'
});

const TOTAL_PRODUCTS = parseInt(process.env.TOTAL_PRODUCTS || '200000');
const BATCH_SIZE = 1000;

const categories = [
  'electronics', 'books', 'clothing', 'food', 'toys',
  'furniture', 'sports', 'beauty', 'automotive', 'home'
];

const adjectives = [
  'Premium', 'Deluxe', 'Standard', 'Basic', 'Pro',
  'Ultra', 'Mega', 'Super', 'Advanced', 'Classic'
];

const nouns = [
  'Widget', 'Gadget', 'Device', 'Tool', 'Product',
  'Item', 'Article', 'Object', 'Thing', 'Piece'
];

function generateProduct(id: number) {
  const category = categories[Math.floor(Math.random() * categories.length)];
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  
  const name = `${adjective} ${noun} ${id}`;
  const price = parseFloat((Math.random() * 1000 + 10).toFixed(2));
  
  // Gerar descrições de tamanhos variados
  let description: string;
  const rand = Math.random();
  
  if (rand < 0.5) {
    // 50% - Pequeno (0.5KB)
    description = `Short description for ${name}.`;
  } else if (rand < 0.8) {
    // 30% - Médio (4KB)
    description = `Medium description for ${name}. `.repeat(100);
  } else {
    // 20% - Grande (50KB)
    description = `Large detailed description for ${name}. `.repeat(1000);
  }

  // Metadata adicional para produtos grandes
  const metadata = rand > 0.8 ? {
    images: ['url1', 'url2', 'url3'],
    specifications: { weight: '1kg', dimensions: '10x10x10' },
    reviews: Array(10).fill({ rating: 5, comment: 'Great product!' })
  } : null;

  return {
    id,
    name,
    category,
    price,
    description,
    metadata: metadata ? JSON.stringify(metadata) : null
  };
}

async function createTable() {
  await pool.query(`
    DROP TABLE IF EXISTS products;
    
    CREATE TABLE products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL,
      price DECIMAL(10, 2) NOT NULL,
      description TEXT,
      metadata JSONB,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX idx_products_category ON products(category);
    CREATE INDEX idx_products_price ON products(price DESC);
  `);
  
  console.log('✅ Table created successfully');
}

async function insertBatch(products: any[]) {
  const values = products.map((p, idx) => {
    const base = idx * 6;
    return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6})`;
  }).join(',');

  const params = products.flatMap(p => [
    p.name, p.category, p.price, p.description, p.metadata, new Date()
  ]);

  await pool.query(`
    INSERT INTO products (name, category, price, description, metadata, created_at)
    VALUES ${values}
  `, params);
}

async function seedDatabase() {
  console.log(`
  ╔═══════════════════════════════════════╗
  ║  Seeding Database                     ║
  ║  Total Products: ${TOTAL_PRODUCTS.toLocaleString().padEnd(20)} ║
  ║  Batch Size: ${BATCH_SIZE.toString().padEnd(24)} ║
  ╚═══════════════════════════════════════╝
  `);

  try {
    await createTable();

    const totalBatches = Math.ceil(TOTAL_PRODUCTS / BATCH_SIZE);
    
    for (let batch = 0; batch < totalBatches; batch++) {
      const startId = batch * BATCH_SIZE + 1;
      const endId = Math.min((batch + 1) * BATCH_SIZE, TOTAL_PRODUCTS);
      
      const products = [];
      for (let id = startId; id <= endId; id++) {
        products.push(generateProduct(id));
      }

      await insertBatch(products);

      const progress = ((batch + 1) / totalBatches * 100).toFixed(1);
      process.stdout.write(`\r📊 Progress: ${progress}% (${endId.toLocaleString()}/${TOTAL_PRODUCTS.toLocaleString()} products)`);
    }

    console.log('\n\n✅ Database seeded successfully!');
    
    const result = await pool.query('SELECT COUNT(*) FROM products');
    console.log(`📦 Total products in database: ${parseInt(result.rows[0].count).toLocaleString()}`);

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seedDatabase();
