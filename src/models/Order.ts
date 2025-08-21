import pool from '../config/database';
import { Order, OrderItem, PaginationParams, PaginatedResponse } from '../types';
import { generateId, getPaginationParams } from '../utils';

export class OrderModel {
  static async create(userId: string, items: Array<{ productId: string; quantity: number; price: number }>): Promise<Order> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const orderId = generateId();
      const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

      // Create order
      await connection.execute(
        'INSERT INTO orders (id, userId, totalAmount) VALUES (?, ?, ?)',
        [orderId, userId, totalAmount]
      );

      // Create order items
      for (const item of items) {
        const itemId = generateId();
        await connection.execute(
          'INSERT INTO order_items (id, orderId, productId, quantity, price) VALUES (?, ?, ?, ?, ?)',
          [itemId, orderId, item.productId, item.quantity, item.price]
        );
      }

      await connection.commit();

      return this.findById(orderId) as Promise<Order>;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async findById(id: string): Promise<Order | null> {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM orders WHERE id = ?',
        [id]
      );

      const orders = rows as Order[];
      return orders.length > 0 ? orders[0] : null;
    } finally {
      connection.release();
    }
  }

  static async findByUserId(userId: string, params?: PaginationParams): Promise<PaginatedResponse<Order>> {
    const connection = await pool.getConnection();
    try {
      const { page, limit, offset } = getPaginationParams(
        params?.page?.toString(),
        params?.limit?.toString()
      );

      // Get total count
      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM orders WHERE userId = ?',
        [userId]
      );
      const total = (countResult as any)[0].total;

      // Get orders with pagination
      const [rows] = await connection.execute(
        'SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC LIMIT ? OFFSET ?',
        [userId, limit, offset]
      );

      const orders = rows as Order[];

      return {
        data: orders,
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

  static async getOrderItems(orderId: string): Promise<OrderItem[]> {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(`
        SELECT 
          oi.*,
          p.id as product_id,
          p.name as product_name,
          p.description as product_description,
          p.price as product_price,
          p.stock as product_stock,
          p.imageUrl as product_imageUrl,
          p.attributes as product_attributes
        FROM order_items oi
        JOIN products p ON oi.productId = p.id
        WHERE oi.orderId = ?
        ORDER BY oi.createdAt ASC
      `, [orderId]);

      const items = rows as any[];
      return items.map(item => ({
        id: item.id,
        orderId: item.orderId,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
        createdAt: item.createdAt,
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

  static async updateStatus(id: string, status: 'pending' | 'completed' | 'cancelled'): Promise<Order | null> {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(
        'UPDATE orders SET status = ? WHERE id = ?',
        [status, id]
      );

      if ((result as any).affectedRows === 0) {
        return null;
      }

      return this.findById(id);
    } finally {
      connection.release();
    }
  }

  static async getAllOrders(params?: PaginationParams): Promise<PaginatedResponse<Order>> {
    const connection = await pool.getConnection();
    try {
      const { page, limit, offset } = getPaginationParams(
        params?.page?.toString(),
        params?.limit?.toString()
      );

      // Get total count
      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM orders'
      );
      const total = (countResult as any)[0].total;

      // Get orders with pagination
      const [rows] = await connection.execute(`
        SELECT o.*, u.name as user_name, u.email as user_email
        FROM orders o
        JOIN users u ON o.userId = u.id
        ORDER BY o.createdAt DESC
        LIMIT ? OFFSET ?
      `, [limit, offset]);

      const orders = rows as any[];
      const formattedOrders = orders.map(order => ({
        id: order.id,
        userId: order.userId,
        status: order.status,
        totalAmount: order.totalAmount,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        user: {
          name: order.user_name,
          email: order.user_email
        }
      }));

      return {
        data: formattedOrders,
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

  static async getOrderWithItems(id: string): Promise<{ order: Order | null; items: OrderItem[] }> {
    const order = await this.findById(id);
    if (!order) {
      return { order: null, items: [] };
    }

    const items = await this.getOrderItems(id);
    return { order, items };
  }

  static async deleteOrder(id: string): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Delete order items first
      await connection.execute(
        'DELETE FROM order_items WHERE orderId = ?',
        [id]
      );

      // Delete order
      const [result] = await connection.execute(
        'DELETE FROM orders WHERE id = ?',
        [id]
      );

      await connection.commit();
      return (result as any).affectedRows > 0;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}
