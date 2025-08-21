import pool from '../config/database';
import { Product, CreateProductRequest, UpdateProductRequest, PaginationParams, PaginatedResponse } from '../types';
import { generateId, getPaginationParams } from '../utils';

export class ProductModel {
  static async create(productData: CreateProductRequest, imageUrl?: string): Promise<Product> {
    const connection = await pool.getConnection();
    try {
      const id = generateId();
      const attributes = productData.attributes ? JSON.stringify(productData.attributes) : null;
      
      const [result] = await connection.execute(
        'INSERT INTO products (id, name, description, price, stock, imageUrl, attributes) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, productData.name, productData.description, productData.price, productData.stock, imageUrl, attributes]
      );

      return this.findById(id) as Promise<Product>;
    } finally {
      connection.release();
    }
  }

  static async findById(id: string): Promise<Product | null> {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM products WHERE id = ?',
        [id]
      );

      const products = rows as Product[];
      if (products.length === 0) return null;

      const product = products[0];
      if (product.attributes) {
        product.attributes = JSON.parse(product.attributes as string);
      }

      return product;
    } finally {
      connection.release();
    }
  }

  static async findAll(params?: PaginationParams): Promise<PaginatedResponse<Product>> {
    const connection = await pool.getConnection();
    try {
      const { page, limit, offset } = getPaginationParams(
        params?.page?.toString(),
        params?.limit?.toString()
      );

      // Get total count
      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM products'
      );
      const total = (countResult as any)[0].total;

      // Get products with pagination
      const [rows] = await connection.execute(
        'SELECT * FROM products ORDER BY createdAt DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );

      const products = rows as Product[];
      products.forEach(product => {
        if (product.attributes) {
          product.attributes = JSON.parse(product.attributes as string);
        }
      });

      return {
        data: products,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } finally {
      connection.release();
    }
  }

  static async update(id: string, updateData: UpdateProductRequest, imageUrl?: string): Promise<Product | null> {
    const connection = await pool.getConnection();
    try {
      const existingProduct = await this.findById(id);
      if (!existingProduct) return null;

      const updates: string[] = [];
      const values: any[] = [];

      if (updateData.name !== undefined) {
        updates.push('name = ?');
        values.push(updateData.name);
      }

      if (updateData.description !== undefined) {
        updates.push('description = ?');
        values.push(updateData.description);
      }

      if (updateData.price !== undefined) {
        updates.push('price = ?');
        values.push(updateData.price);
      }

      if (updateData.stock !== undefined) {
        updates.push('stock = ?');
        values.push(updateData.stock);
      }

      if (imageUrl !== undefined) {
        updates.push('imageUrl = ?');
        values.push(imageUrl);
      }

      if (updateData.attributes !== undefined) {
        updates.push('attributes = ?');
        values.push(JSON.stringify(updateData.attributes));
      }

      if (updates.length === 0) return existingProduct;

      values.push(id);
      const [result] = await connection.execute(
        `UPDATE products SET ${updates.join(', ')} WHERE id = ?`,
        values
      );

      return this.findById(id);
    } finally {
      connection.release();
    }
  }

  static async delete(id: string): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(
        'DELETE FROM products WHERE id = ?',
        [id]
      );

      return (result as any).affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  static async updateStock(id: string, quantity: number): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(
        'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
        [quantity, id, quantity]
      );

      return (result as any).affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  static async checkStock(id: string, quantity: number): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT stock FROM products WHERE id = ?',
        [id]
      );

      const products = rows as Product[];
      if (products.length === 0) return false;

      return products[0].stock >= quantity;
    } finally {
      connection.release();
    }
  }

  static async searchProducts(query: string, params?: PaginationParams): Promise<PaginatedResponse<Product>> {
    const connection = await pool.getConnection();
    try {
      const { page, limit, offset } = getPaginationParams(
        params?.page?.toString(),
        params?.limit?.toString()
      );

      const searchQuery = `%${query}%`;

      // Get total count
      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM products WHERE name LIKE ? OR description LIKE ?',
        [searchQuery, searchQuery]
      );
      const total = (countResult as any)[0].total;

      // Get products with pagination
      const [rows] = await connection.execute(
        'SELECT * FROM products WHERE name LIKE ? OR description LIKE ? ORDER BY createdAt DESC LIMIT ? OFFSET ?',
        [searchQuery, searchQuery, limit, offset]
      );

      const products = rows as Product[];
      products.forEach(product => {
        if (product.attributes) {
          product.attributes = JSON.parse(product.attributes as string);
        }
      });

      return {
        data: products,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } finally {
      connection.release();
    }
  }
}
