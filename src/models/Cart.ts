import pool from '../config/database';
import { Cart, CartItem, AddToCartRequest, UpdateCartItemRequest } from '../types';
import { generateId } from '../utils';

export class CartModel {
  static async getOrCreateCart(userId: string): Promise<Cart> {
    const connection = await pool.getConnection();
    try {
      // Check if cart exists
      const [existingRows] = await connection.execute(
        'SELECT * FROM carts WHERE userId = ?',
        [userId]
      );

      const existingCarts = existingRows as Cart[];
      if (existingCarts.length > 0) {
        return existingCarts[0];
      }

      // Create new cart
      const id = generateId();
      await connection.execute(
        'INSERT INTO carts (id, userId) VALUES (?, ?)',
        [id, userId]
      );

      return { id, userId, createdAt: new Date(), updatedAt: new Date() };
    } finally {
      connection.release();
    }
  }

  static async addItem(userId: string, itemData: AddToCartRequest): Promise<CartItem> {
    const connection = await pool.getConnection();
    try {
      const cart = await this.getOrCreateCart(userId);
      const id = generateId();

      // Check if item already exists in cart
      const [existingRows] = await connection.execute(
        'SELECT * FROM cart_items WHERE cartId = ? AND productId = ?',
        [cart.id, itemData.productId]
      );

      const existingItems = existingRows as CartItem[];
      if (existingItems.length > 0) {
        // Update quantity
        const newQuantity = existingItems[0].quantity + itemData.quantity;
        await connection.execute(
          'UPDATE cart_items SET quantity = ? WHERE id = ?',
          [newQuantity, existingItems[0].id]
        );

        return { ...existingItems[0], quantity: newQuantity };
      }

      // Add new item
      await connection.execute(
        'INSERT INTO cart_items (id, cartId, productId, quantity) VALUES (?, ?, ?, ?)',
        [id, cart.id, itemData.productId, itemData.quantity]
      );

      return {
        id,
        cartId: cart.id,
        productId: itemData.productId,
        quantity: itemData.quantity,
        createdAt: new Date(),
        updatedAt: new Date()
      };
    } finally {
      connection.release();
    }
  }

  static async updateItem(userId: string, productId: string, updateData: UpdateCartItemRequest): Promise<CartItem | null> {
    const connection = await pool.getConnection();
    try {
      const cart = await this.getOrCreateCart(userId);

      const [result] = await connection.execute(
        'UPDATE cart_items SET quantity = ? WHERE cartId = ? AND productId = ?',
        [updateData.quantity, cart.id, productId]
      );

      if ((result as any).affectedRows === 0) {
        return null;
      }

      return this.getItemByProductId(cart.id, productId);
    } finally {
      connection.release();
    }
  }

  static async removeItem(userId: string, productId: string): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const cart = await this.getOrCreateCart(userId);

      const [result] = await connection.execute(
        'DELETE FROM cart_items WHERE cartId = ? AND productId = ?',
        [cart.id, productId]
      );

      return (result as any).affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  static async getCart(userId: string): Promise<CartItem[]> {
    const connection = await pool.getConnection();
    try {
      const cart = await this.getOrCreateCart(userId);

      const [rows] = await connection.execute(`
        SELECT 
          ci.*,
          p.id as product_id,
          p.name as product_name,
          p.description as product_description,
          p.price as product_price,
          p.stock as product_stock,
          p.imageUrl as product_imageUrl,
          p.attributes as product_attributes
        FROM cart_items ci
        JOIN products p ON ci.productId = p.id
        WHERE ci.cartId = ?
        ORDER BY ci.createdAt DESC
      `, [cart.id]);

      const items = rows as any[];
      return items.map(item => ({
        id: item.id,
        cartId: item.cartId,
        productId: item.productId,
        quantity: item.quantity,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        product: {
          id: item.product_id,
          name: item.product_name,
          description: item.product_description,
          price: item.product_price,
          stock: item.product_stock,
          imageUrl: item.product_imageUrl,
          attributes: item.product_attributes ? JSON.parse(item.product_attributes) : null,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt
        }
      }));
    } finally {
      connection.release();
    }
  }

  static async clearCart(userId: string): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const cart = await this.getOrCreateCart(userId);

      const [result] = await connection.execute(
        'DELETE FROM cart_items WHERE cartId = ?',
        [cart.id]
      );

      return true;
    } finally {
      connection.release();
    }
  }

  static async getItemByProductId(cartId: string, productId: string): Promise<CartItem | null> {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM cart_items WHERE cartId = ? AND productId = ?',
        [cartId, productId]
      );

      const items = rows as CartItem[];
      return items.length > 0 ? items[0] : null;
    } finally {
      connection.release();
    }
  }

  static async getCartTotal(userId: string): Promise<number> {
    const connection = await pool.getConnection();
    try {
      const cart = await this.getOrCreateCart(userId);

      const [rows] = await connection.execute(`
        SELECT SUM(ci.quantity * p.price) as total
        FROM cart_items ci
        JOIN products p ON ci.productId = p.id
        WHERE ci.cartId = ?
      `, [cart.id]);

      const result = rows as any[];
      return result[0].total || 0;
    } finally {
      connection.release();
    }
  }
}
