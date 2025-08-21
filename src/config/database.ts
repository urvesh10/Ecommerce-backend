import * as mysql from 'mysql';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig: mysql.PoolConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'rootpassword',
  database: process.env.DB_NAME || 'ecommerce_db',
  multipleStatements: true,
  connectionLimit: 10,
  acquireTimeout: 60000,
  timeout: 60000
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test database connection
export const testConnection = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    pool.getConnection((err: mysql.MysqlError | null, connection: mysql.PoolConnection) => {
      if (err) {
        console.error('❌ Database connection failed:', err);
        reject(err);
        return;
      }
      console.log('✅ Database connected successfully');
      connection.release();
      resolve();
    });
  });
};

// Initialize database tables
export const initializeDatabase = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    pool.getConnection((err: mysql.MysqlError | null, connection: mysql.PoolConnection) => {
      if (err) {
        console.error('❌ Database initialization failed:', err);
        reject(err);
        return;
      }

      const createTables = [
        // Create Users table
        `CREATE TABLE IF NOT EXISTS users (
          id VARCHAR(36) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE NOT NULL,
          passwordHash VARCHAR(255) NOT NULL,
          role ENUM('user', 'admin') DEFAULT 'user',
          createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )`,
        
        // Create Products table
        `CREATE TABLE IF NOT EXISTS products (
          id VARCHAR(36) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          price DECIMAL(10,2) NOT NULL,
          stock INT NOT NULL DEFAULT 0,
          imageUrl VARCHAR(500),
          attributes JSON,
          createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )`,
        
        // Create Carts table
        `CREATE TABLE IF NOT EXISTS carts (
          id VARCHAR(36) PRIMARY KEY,
          userId VARCHAR(36) NOT NULL,
          createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
        )`,
        
        // Create CartItems table
        `CREATE TABLE IF NOT EXISTS cart_items (
          id VARCHAR(36) PRIMARY KEY,
          cartId VARCHAR(36) NOT NULL,
          productId VARCHAR(36) NOT NULL,
          quantity INT NOT NULL DEFAULT 1,
          createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (cartId) REFERENCES carts(id) ON DELETE CASCADE,
          FOREIGN KEY (productId) REFERENCES products(id) ON DELETE CASCADE
        )`,
        
        // Create Orders table
        `CREATE TABLE IF NOT EXISTS orders (
          id VARCHAR(36) PRIMARY KEY,
          userId VARCHAR(36) NOT NULL,
          status ENUM('pending', 'completed', 'cancelled') DEFAULT 'pending',
          totalAmount DECIMAL(10,2) NOT NULL,
          createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
        )`,
        
        // Create OrderItems table
        `CREATE TABLE IF NOT EXISTS order_items (
          id VARCHAR(36) PRIMARY KEY,
          orderId VARCHAR(36) NOT NULL,
          productId VARCHAR(36) NOT NULL,
          quantity INT NOT NULL,
          price DECIMAL(10,2) NOT NULL,
          createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (orderId) REFERENCES orders(id) ON DELETE CASCADE,
          FOREIGN KEY (productId) REFERENCES products(id) ON DELETE CASCADE
        )`
      ];

      let completed = 0;
      const total = createTables.length;

      createTables.forEach((query) => {
        connection.query(query, (err: mysql.MysqlError | null) => {
          if (err) {
            console.error('❌ Error creating table:', err);
            connection.release();
            reject(err);
            return;
          }
          
          completed++;
          if (completed === total) {
            console.log('✅ Database tables initialized successfully');
            connection.release();
            resolve();
          }
        });
      });
    });
  });
};

export default pool;
