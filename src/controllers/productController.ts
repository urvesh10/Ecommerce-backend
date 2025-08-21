import { Request, Response } from 'express';
import { ProductModel } from '../models/Product';
import { uploadToS3, deleteFromS3, successResponse, errorResponse } from '../utils';
import { CreateProductRequest, UpdateProductRequest } from '../types';

export class ProductController {
  static async createProduct(req: Request, res: Response): Promise<void> {
    try {
      const productData: CreateProductRequest = req.body;
      let imageUrl: string | undefined;

      // Handle file upload if present
      if (req.file) {
        try {
          const uploadResult = await uploadToS3(req.file);
          imageUrl = uploadResult.url;
        } catch (uploadError) {
          res.status(400).json(errorResponse('File upload failed', uploadError));
          return;
        }
      }

      // Validation
      if (!productData.name || !productData.description || !productData.price || productData.stock === undefined) {
        res.status(400).json(errorResponse('Name, description, price, and stock are required'));
        return;
      }

      if (productData.price <= 0) {
        res.status(400).json(errorResponse('Price must be greater than 0'));
        return;
      }

      if (productData.stock < 0) {
        res.status(400).json(errorResponse('Stock cannot be negative'));
        return;
      }

      const product = await ProductModel.create(productData, imageUrl);
      res.status(201).json(successResponse(product, 'Product created successfully'));
    } catch (error) {
      console.error('Create product error:', error);
      res.status(500).json(errorResponse('Failed to create product', error));
    }
  }

  static async getAllProducts(req: Request, res: Response): Promise<void> {
    try {
      const page = req.query.page as string;
      const limit = req.query.limit as string;
      const search = req.query.search as string;

      let result;
      if (search) {
        result = await ProductModel.searchProducts(search, { page: parseInt(page), limit: parseInt(limit) });
      } else {
        result = await ProductModel.findAll({ page: parseInt(page), limit: parseInt(limit) });
      }

      res.status(200).json(successResponse(result, 'Products retrieved successfully'));
    } catch (error) {
      console.error('Get products error:', error);
      res.status(500).json(errorResponse('Failed to get products', error));
    }
  }

  static async getProductById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const product = await ProductModel.findById(id);

      if (!product) {
        res.status(404).json(errorResponse('Product not found'));
        return;
      }

      res.status(200).json(successResponse(product, 'Product retrieved successfully'));
    } catch (error) {
      console.error('Get product error:', error);
      res.status(500).json(errorResponse('Failed to get product', error));
    }
  }

  static async updateProduct(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updateData: UpdateProductRequest = req.body;
      let imageUrl: string | undefined;

      // Check if product exists
      const existingProduct = await ProductModel.findById(id);
      if (!existingProduct) {
        res.status(404).json(errorResponse('Product not found'));
        return;
      }

      // Handle file upload if present
      if (req.file) {
        try {
          const uploadResult = await uploadToS3(req.file);
          imageUrl = uploadResult.url;

          // Delete old image if exists
          if (existingProduct.imageUrl) {
            try {
              const oldKey = existingProduct.imageUrl.split('/').pop();
              if (oldKey) {
                await deleteFromS3(`products/${oldKey}`);
              }
            } catch (deleteError) {
              console.error('Failed to delete old image:', deleteError);
            }
          }
        } catch (uploadError) {
          res.status(400).json(errorResponse('File upload failed', uploadError));
          return;
        }
      }

      // Validation
      if (updateData.price !== undefined && updateData.price <= 0) {
        res.status(400).json(errorResponse('Price must be greater than 0'));
        return;
      }

      if (updateData.stock !== undefined && updateData.stock < 0) {
        res.status(400).json(errorResponse('Stock cannot be negative'));
        return;
      }

      const updatedProduct = await ProductModel.update(id, updateData, imageUrl);
      if (!updatedProduct) {
        res.status(404).json(errorResponse('Product not found'));
        return;
      }

      res.status(200).json(successResponse(updatedProduct, 'Product updated successfully'));
    } catch (error) {
      console.error('Update product error:', error);
      res.status(500).json(errorResponse('Failed to update product', error));
    }
  }

  static async deleteProduct(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      // Check if product exists
      const existingProduct = await ProductModel.findById(id);
      if (!existingProduct) {
        res.status(404).json(errorResponse('Product not found'));
        return;
      }

      // Delete image from S3 if exists
      if (existingProduct.imageUrl) {
        try {
          const key = existingProduct.imageUrl.split('/').pop();
          if (key) {
            await deleteFromS3(`products/${key}`);
          }
        } catch (deleteError) {
          console.error('Failed to delete image from S3:', deleteError);
        }
      }

      const deleted = await ProductModel.delete(id);
      if (!deleted) {
        res.status(404).json(errorResponse('Product not found'));
        return;
      }

      res.status(200).json(successResponse(null, 'Product deleted successfully'));
    } catch (error) {
      console.error('Delete product error:', error);
      res.status(500).json(errorResponse('Failed to delete product', error));
    }
  }

  static async searchProducts(req: Request, res: Response): Promise<void> {
    try {
      const { q } = req.query;
      const page = req.query.page as string;
      const limit = req.query.limit as string;

      if (!q) {
        res.status(400).json(errorResponse('Search query is required'));
        return;
      }

      const result = await ProductModel.searchProducts(q as string, {
        page: parseInt(page),
        limit: parseInt(limit)
      });

      res.status(200).json(successResponse(result, 'Search completed successfully'));
    } catch (error) {
      console.error('Search products error:', error);
      res.status(500).json(errorResponse('Failed to search products', error));
    }
  }
}
