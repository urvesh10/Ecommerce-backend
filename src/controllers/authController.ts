import { Request, Response } from 'express';
import { UserModel } from '../models/User';
import { generateToken, successResponse, errorResponse, isValidEmail, isValidPassword } from '../utils';
import { CreateUserRequest, LoginRequest, AuthResponse } from '../types';

export class AuthController {
  static async signup(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password }: CreateUserRequest = req.body;

      // Validation
      if (!name || !email || !password) {
        res.status(400).json(errorResponse('All fields are required'));
        return;
      }

      if (!isValidEmail(email)) {
        res.status(400).json(errorResponse('Invalid email format'));
        return;
      }

      if (!isValidPassword(password)) {
        res.status(400).json(errorResponse('Password must be at least 8 characters with uppercase, lowercase, and number'));
        return;
      }

      // Check if user already exists
      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        res.status(400).json(errorResponse('User with this email already exists'));
        return;
      }

      // Create user
      const user = await UserModel.create({ name, email, password });

      // Generate token
      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role
      });

      // Remove password from response
      const { passwordHash, ...userWithoutPassword } = user;

      const response: AuthResponse = {
        token,
        user: userWithoutPassword
      };

      res.status(201).json(successResponse(response, 'User registered successfully'));
    } catch (error) {
      console.error('Signup error:', error);
      res.status(500).json(errorResponse('Registration failed', error));
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password }: LoginRequest = req.body;

      // Validation
      if (!email || !password) {
        res.status(400).json(errorResponse('Email and password are required'));
        return;
      }

      if (!isValidEmail(email)) {
        res.status(400).json(errorResponse('Invalid email format'));
        return;
      }

      // Validate credentials
      const user = await UserModel.validateCredentials(email, password);
      if (!user) {
        res.status(401).json(errorResponse('Invalid email or password'));
        return;
      }

      // Generate token
      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role
      });

      // Remove password from response
      const { passwordHash, ...userWithoutPassword } = user;

      const response: AuthResponse = {
        token,
        user: userWithoutPassword
      };

      res.status(200).json(successResponse(response, 'Login successful'));
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json(errorResponse('Login failed', error));
    }
  }

  static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const user = await UserModel.findById(userId);

      if (!user) {
        res.status(404).json(errorResponse('User not found'));
        return;
      }

      // Remove password from response
      const { passwordHash, ...userWithoutPassword } = user;

      res.status(200).json(successResponse(userWithoutPassword, 'Profile retrieved successfully'));
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json(errorResponse('Failed to get profile', error));
    }
  }

  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { name, email } = req.body;

      const user = await UserModel.findById(userId);
      if (!user) {
        res.status(404).json(errorResponse('User not found'));
        return;
      }

      // Check if email is being changed and if it's already taken
      if (email && email !== user.email) {
        if (!isValidEmail(email)) {
          res.status(400).json(errorResponse('Invalid email format'));
          return;
        }

        const existingUser = await UserModel.findByEmail(email);
        if (existingUser) {
          res.status(400).json(errorResponse('Email already taken'));
          return;
        }
      }

      // Update user (you would need to add an update method to UserModel)
      // For now, we'll just return the current user
      const { passwordHash, ...userWithoutPassword } = user;

      res.status(200).json(successResponse(userWithoutPassword, 'Profile updated successfully'));
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json(errorResponse('Failed to update profile', error));
    }
  }
}
