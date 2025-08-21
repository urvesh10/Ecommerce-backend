import { Request, Response } from 'express';
import { OrderModel } from '../models/Order';
import { CartModel } from '../models/Cart';
import { ProductModel } from '../models/Product';
import { successResponse, errorResponse } from '../utils';

export class OrderController {
  static async placeOrder(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;

      // Get user's cart
      const cartItems = await CartModel.getCart(userId);
      if (cartItems.length === 0) {
        res.status(400).json(errorResponse('Cart is empty'));
        return;
      }

      // Validate stock for all items
      for (const item of cartItems) {
        if (!item.product) {
          res.status(400).json(errorResponse(`Product not found for item: ${item.productId}`));
          return;
        }

        if (!(await ProductModel.checkStock(item.productId, item.quantity))) {
          res.status(400).json(errorResponse(`Insufficient stock for product: ${item.product.name}`));
          return;
        }
      }

      // Prepare order items
      const orderItems = cartItems.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.product!.price
      }));

      // Create order
      const order = await OrderModel.create(userId, orderItems);

      // Update product stock
      for (const item of cartItems) {
        await ProductModel.updateStock(item.productId, item.quantity);
      }

      // Clear cart
      await CartModel.clearCart(userId);

      // Get order with items
      const orderWithItems = await OrderModel.getOrderWithItems(order.id);

      res.status(201).json(successResponse(orderWithItems, 'Order placed successfully'));
    } catch (error) {
      console.error('Place order error:', error);
      res.status(500).json(errorResponse('Failed to place order', error));
    }
  }

  static async getUserOrders(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const page = req.query.page as string;
      const limit = req.query.limit as string;

      const result = await OrderModel.findByUserId(userId, {
        page: parseInt(page),
        limit: parseInt(limit)
      });

      res.status(200).json(successResponse(result, 'Orders retrieved successfully'));
    } catch (error) {
      console.error('Get user orders error:', error);
      res.status(500).json(errorResponse('Failed to get orders', error));
    }
  }

  static async getOrderById(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { id } = req.params;

      const order = await OrderModel.findById(id);
      if (!order) {
        res.status(404).json(errorResponse('Order not found'));
        return;
      }

      // Check if user owns this order or is admin
      if (order.userId !== userId && (req as any).user.role !== 'admin') {
        res.status(403).json(errorResponse('Access denied'));
        return;
      }

      const orderWithItems = await OrderModel.getOrderWithItems(id);
      res.status(200).json(successResponse(orderWithItems, 'Order retrieved successfully'));
    } catch (error) {
      console.error('Get order error:', error);
      res.status(500).json(errorResponse('Failed to get order', error));
    }
  }

  static async getAllOrders(req: Request, res: Response): Promise<void> {
    try {
      const page = req.query.page as string;
      const limit = req.query.limit as string;

      const result = await OrderModel.getAllOrders({
        page: parseInt(page),
        limit: parseInt(limit)
      });

      res.status(200).json(successResponse(result, 'Orders retrieved successfully'));
    } catch (error) {
      console.error('Get all orders error:', error);
      res.status(500).json(errorResponse('Failed to get orders', error));
    }
  }

  static async updateOrderStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      // Validation
      if (!status || !['pending', 'completed', 'cancelled'].includes(status)) {
        res.status(400).json(errorResponse('Valid status is required: pending, completed, or cancelled'));
        return;
      }

      const order = await OrderModel.findById(id);
      if (!order) {
        res.status(404).json(errorResponse('Order not found'));
        return;
      }

      const updatedOrder = await OrderModel.updateStatus(id, status);
      if (!updatedOrder) {
        res.status(404).json(errorResponse('Order not found'));
        return;
      }

      res.status(200).json(successResponse(updatedOrder, 'Order status updated successfully'));
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(500).json(errorResponse('Failed to update order status', error));
    }
  }

  static async cancelOrder(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { id } = req.params;

      const order = await OrderModel.findById(id);
      if (!order) {
        res.status(404).json(errorResponse('Order not found'));
        return;
      }

      // Check if user owns this order or is admin
      if (order.userId !== userId && (req as any).user.role !== 'admin') {
        res.status(403).json(errorResponse('Access denied'));
        return;
      }

      // Check if order can be cancelled
      if (order.status !== 'pending') {
        res.status(400).json(errorResponse('Only pending orders can be cancelled'));
        return;
      }

      const updatedOrder = await OrderModel.updateStatus(id, 'cancelled');
      if (!updatedOrder) {
        res.status(404).json(errorResponse('Order not found'));
        return;
      }

      // Restore product stock if order is cancelled
      const orderItems = await OrderModel.getOrderItems(id);
      for (const item of orderItems) {
        await ProductModel.updateStock(item.productId, -item.quantity); // Negative to add back
      }

      res.status(200).json(successResponse(updatedOrder, 'Order cancelled successfully'));
    } catch (error) {
      console.error('Cancel order error:', error);
      res.status(500).json(errorResponse('Failed to cancel order', error));
    }
  }

  static async getOrderStatistics(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const userOrders = await OrderModel.findByUserId(userId);

      const statistics = {
        totalOrders: userOrders.data.length,
        totalSpent: userOrders.data.reduce((sum, order) => sum + order.totalAmount, 0),
        pendingOrders: userOrders.data.filter(order => order.status === 'pending').length,
        completedOrders: userOrders.data.filter(order => order.status === 'completed').length,
        cancelledOrders: userOrders.data.filter(order => order.status === 'cancelled').length
      };

      res.status(200).json(successResponse(statistics, 'Order statistics retrieved successfully'));
    } catch (error) {
      console.error('Get order statistics error:', error);
      res.status(500).json(errorResponse('Failed to get order statistics', error));
    }
  }
}
