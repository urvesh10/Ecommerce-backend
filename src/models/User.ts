import pool from '../config/database';
import { User, CreateUserRequest } from '../types';
import { hashPassword, comparePassword, generateId } from '../utils';

export class UserModel {
  static async create(userData: CreateUserRequest): Promise<User> {
    const connection = await pool.getConnection();
    try {
      const id = generateId();
      const passwordHash = await hashPassword(userData.password);
      
      const [result] = await connection.execute(
        'INSERT INTO users (id, name, email, passwordHash) VALUES (?, ?, ?, ?)',
        [id, userData.name, userData.email, passwordHash]
      );

      return this.findById(id) as Promise<User>;
    } finally {
      connection.release();
    }
  }

  static async findById(id: string): Promise<User | null> {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM users WHERE id = ?',
        [id]
      );

      const users = rows as User[];
      return users.length > 0 ? users[0] : null;
    } finally {
      connection.release();
    }
  }

  static async findByEmail(email: string): Promise<User | null> {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );

      const users = rows as User[];
      return users.length > 0 ? users[0] : null;
    } finally {
      connection.release();
    }
  }

  static async updateRole(id: string, role: 'user' | 'admin'): Promise<User | null> {
    const connection = await pool.getConnection();
    try {
      await connection.execute(
        'UPDATE users SET role = ? WHERE id = ?',
        [role, id]
      );

      return this.findById(id);
    } finally {
      connection.release();
    }
  }

  static async validateCredentials(email: string, password: string): Promise<User | null> {
    const user = await this.findByEmail(email);
    if (!user) {
      return null;
    }

    const isValid = await comparePassword(password, user.passwordHash);
    return isValid ? user : null;
  }

  static async getAllUsers(): Promise<User[]> {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT id, name, email, role, createdAt, updatedAt FROM users ORDER BY createdAt DESC'
      );

      return rows as User[];
    } finally {
      connection.release();
    }
  }

  static async deleteUser(id: string): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(
        'DELETE FROM users WHERE id = ?',
        [id]
      );

      return (result as any).affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}
