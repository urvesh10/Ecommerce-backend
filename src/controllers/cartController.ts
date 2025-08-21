import { Request, Response } from 'express';
import { CartModel } from '../models/Cart';
import { ProductModel } from '../models/Product';
import { successResponse, errorResponse } from '../utils';
import { AddToCartRequest, UpdateCartItemRequest } from '../types';

export class CartController {
  static async addToCart(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { productId, quantity }: AddToCartRequest = req.body;

      // Validation
      if (!productId || !quantity) {
        res.status(400).json(errorResponse('Product ID and quantity are required'));
        return;
      }

      if (quantity <= 0) {
        res.status(400).json(errorResponse('Quantity must be greater than 0'));
        return;
      }

      // Check if product exists
      const product = await ProductModel.findById(productId);
      if (!product) {
        res.status(404).json(errorResponse('Product not found'));
        return;
      }

      // Check stock availability
      if (!(await ProductModel.checkStock(productId, quantity))) {
        res.status(400).json(errorResponse('Insufficient stock'));
        return;
      }

      const cartItem = await CartModel.addItem(userId, { productId, quantity });
      res.status(200).json(successResponse(cartItem, 'Item added to cart successfully'));
    } catch (error) {
      console.error('Add to cart error:', error);
      res.status(500).json(errorResponse('Failed to add item to cart', error));
    }
  }

  static async updateCartItem(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { productId } = req.params;
      const { quantity }: UpdateCartItemRequest = req.body;

      // Validation
      if (!quantity) {
        res.status(400).json(errorResponse('Quantity is required'));
        return;
      }

      if (quantity <= 0) {
        res.status(400).json(errorResponse('Quantity must be greater than 0'));
        return;
      }

      // Check if product exists
      const product = await ProductModel.findById(productId);
      if (!product) {
        res.status(404).json(errorResponse('Product not found'));
        return;
      }

      // Check stock availability
      if (!(await ProductModel.checkStock(productId, quantity))) {
        res.status(400).json(errorResponse('Insufficient stock'));
        return;
      }

      const updatedItem = await CartModel.updateItem(userId, productId, { quantity });
      if (!updatedItem) {
        res.status(404).json(errorResponse('Item not found in cart'));
        return;
      }

      res.status(200).json(successResponse(updatedItem, 'Cart item updated successfully'));
    } catch (error) {
      console.error('Update cart item error:', error);
      res.status(500).json(errorResponse('Failed to update cart item', error));
    }
  }

  static async removeFromCart(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { productId } = req.params;

      const removed = await CartModel.removeItem(userId, productId);
      if (!removed) {
        res.status(404).json(errorResponse('Item not found in cart'));
        return;
      }

      res.status(200).json(successResponse(null, 'Item removed from cart successfully'));
    } catch (error) {
      console.error('Remove from cart error:', error);
      res.status(500).json(errorResponse('Failed to remove item from cart', error));
    }
  }

  static async getCart(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const cartItems = await CartModel.getCart(userId);
      const total = await CartModel.getCartTotal(userId);

      const response = {
        items: cartItems,
        total: total,
        itemCount: cartItems.length
      };

      res.status(200).json(successResponse(response, 'Cart retrieved successfully'));
    } catch (error) {
      console.error('Get cart error:', error);
      res.status(500).json(errorResponse('Failed to get cart', error));
    }
  }

  static async clearCart(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      await CartModel.clearCart(userId);

      res.status(200).json(successResponse(null, 'Cart cleared successfully'));
    } catch (error) {
      console.error('Clear cart error:', error);
      res.status(500).json(errorResponse('Failed to clear cart', error));
    }
  }

  static async getCartSummary(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const cartItems = await CartModel.getCart(userId);
      const total = await CartModel.getCartTotal(userId);

      const summary = {
        itemCount: cartItems.length,
        totalItems: cartItems.reduce((sum, item) => sum + item.quantity, 0),
        total: total
      };

      res.status(200).json(successResponse(summary, 'Cart summary retrieved successfully'));
    } catch (error) {
      console.error('Get cart summary error:', error);
      res.status(500).json(errorResponse('Failed to get cart summary', error));
    }
  }
}
