# E-Commerce Backend API

A complete Node.js e-commerce backend built with TypeScript, Express.js, MySQL, and JWT authentication. This API provides full functionality for user authentication, product management, shopping cart operations, and order processing.

## 🚀 Features

- **Authentication & Authorization**
  - JWT-based authentication
  - User registration and login
  - Role-based access control (Admin/User)
  - Password hashing with bcrypt

- **Product Management**
  - CRUD operations for products
  - Image upload to AWS S3
  - Product search and pagination
  - Stock management

- **Shopping Cart**
  - Add/remove items from cart
  - Update quantities
  - Cart summary and totals
  - Stock validation

- **Order Management**
  - Place orders from cart
  - Order status tracking
  - Order history
  - Stock reduction on order placement

- **Additional Features**
  - Comprehensive error handling
  - Input validation
  - Swagger API documentation
  - Pagination support
  - File upload handling

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: MySQL
- **Authentication**: JWT
- **File Storage**: AWS S3
- **Documentation**: Swagger/OpenAPI
- **Security**: Helmet, CORS
- **Validation**: Custom validation middleware

## 📋 Prerequisites

Before running this application, make sure you have:

- Node.js (v16 or higher)
- Docker and Docker Compose (for database setup)
- MySQL (v8.0 or higher) - optional if using Docker
- AWS S3 bucket (for image uploads)
- npm or yarn package manager

## 🚀 Installation & Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd ecommerce-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Environment Configuration

Copy the example environment file and configure your variables:

```bash
cp env.example .env
```

Edit `.env` file with your configuration:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=ecommerce_db

# JWT Configuration
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=24h

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
S3_BUCKET_NAME=your_s3_bucket_name

# File Upload Configuration
MAX_FILE_SIZE=5242880
```

### 4. Database Setup

#### Option 1: Docker Compose (Recommended)

Start the MySQL database using Docker Compose:

```bash
docker-compose up -d
```

This will start:
- MySQL database on port 3306
- phpMyAdmin on port 8080 (optional)

The database will be automatically configured with:
- Host: `localhost`
- Port: `3306`
- Username: `root`
- Password: `rootpassword`
- Database: `ecommerce_db`

#### Option 2: Local MySQL Installation

Create a MySQL database:

```sql
CREATE DATABASE ecommerce_db;
```

The application will automatically create all necessary tables on startup.

### 5. Build and Run

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

The server will start on `http://localhost:3000`

## 📚 API Documentation

Once the server is running, you can access the interactive API documentation at:

```
http://localhost:3000/api-docs
```

## 🔐 Authentication

### Register a new user

```http
POST /api/auth/signup
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123"
}
```

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "Password123"
}
```

**Response includes JWT token that should be included in subsequent requests:**

```http
Authorization: Bearer <your_jwt_token>
```

## 🛍️ API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Products
- `GET /api/products` - Get all products (with pagination)
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (Admin only)
- `PUT /api/products/:id` - Update product (Admin only)
- `DELETE /api/products/:id` - Delete product (Admin only)
- `GET /api/products/search?q=query` - Search products

### Cart
- `GET /api/cart` - Get user's cart
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update/:productId` - Update cart item quantity
- `DELETE /api/cart/remove/:productId` - Remove item from cart
- `DELETE /api/cart/clear` - Clear cart
- `GET /api/cart/summary` - Get cart summary

### Orders
- `POST /api/orders` - Place order from cart
- `GET /api/orders` - Get user's orders
- `GET /api/orders/:id` - Get order details
- `PUT /api/orders/:id/cancel` - Cancel order
- `GET /api/orders/statistics` - Get order statistics
- `GET /api/orders/all` - Get all orders (Admin only)
- `PUT /api/orders/:id/status` - Update order status (Admin only)

## 🧪 Testing with Postman

### 1. Authentication Flow

1. **Register a new user:**
   ```
   POST http://localhost:3000/api/auth/signup
   Body: {
     "name": "Test User",
     "email": "test@example.com",
     "password": "Password123"
   }
   ```

2. **Login:**
   ```
   POST http://localhost:3000/api/auth/login
   Body: {
     "email": "test@example.com",
     "password": "Password123"
   }
   ```

3. **Copy the JWT token from the response**

### 2. Product Management (Admin)

1. **Create a product:**
   ```
   POST http://localhost:3000/api/products
   Headers: Authorization: Bearer <your_jwt_token>
   Body (form-data):
     - name: "Test Product"
     - description: "A test product"
     - price: 29.99
     - stock: 100
     - image: [file upload]
   ```

2. **Get all products:**
   ```
   GET http://localhost:3000/api/products
   ```

### 3. Cart Operations

1. **Add to cart:**
   ```
   POST http://localhost:3000/api/cart/add
   Headers: Authorization: Bearer <your_jwt_token>
   Body: {
     "productId": "product_id_here",
     "quantity": 2
   }
   ```

2. **Get cart:**
   ```
   GET http://localhost:3000/api/cart
   Headers: Authorization: Bearer <your_jwt_token>
   ```

### 4. Order Flow

1. **Place order:**
   ```
   POST http://localhost:3000/api/orders
   Headers: Authorization: Bearer <your_jwt_token>
   ```

2. **Get orders:**
   ```
   GET http://localhost:3000/api/orders
   Headers: Authorization: Bearer <your_jwt_token>
   ```

## 🔧 Development

### Project Structure

```
src/
├── config/          # Database configuration
├── controllers/     # Route controllers
├── middleware/      # Custom middleware
├── models/          # Database models
├── routes/          # API routes
├── services/        # Business logic services
├── types/           # TypeScript interfaces
├── utils/           # Utility functions
└── index.ts         # Application entry point
```

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm test` - Run tests (if configured)

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `DB_HOST` | Database host | localhost |
| `DB_PORT` | Database port | 3306 |
| `DB_USER` | Database user | root |
| `DB_PASSWORD` | Database password | - |
| `DB_NAME` | Database name | ecommerce_db |
| `JWT_SECRET` | JWT secret key | - |
| `JWT_EXPIRES_IN` | JWT expiration | 24h |
| `AWS_ACCESS_KEY_ID` | AWS access key | - |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key | - |
| `AWS_REGION` | AWS region | us-east-1 |
| `S3_BUCKET_NAME` | S3 bucket name | - |
| `MAX_FILE_SIZE` | Max file upload size | 5242880 |

## 🔒 Security Features

- JWT token authentication
- Password hashing with bcrypt
- Role-based access control
- Input validation and sanitization
- CORS protection
- Helmet security headers
- File upload validation
- SQL injection prevention

## 🐛 Error Handling

The API includes comprehensive error handling:

- Validation errors (400)
- Authentication errors (401)
- Authorization errors (403)
- Not found errors (404)
- Server errors (500)

All errors return a consistent format:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error information (development only)"
}
```

## 📝 Database Schema

The application automatically creates the following tables:

- **users** - User accounts and authentication
- **products** - Product catalog
- **carts** - Shopping carts
- **cart_items** - Items in carts
- **orders** - Customer orders
- **order_items** - Items in orders

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.

## 🆘 Support

For support and questions:

- Check the API documentation at `/api-docs`
- Review the error logs
- Ensure all environment variables are properly configured
- Verify database connection and permissions

## 🔄 Updates

To update the application:

1. Pull the latest changes
2. Install new dependencies: `npm install`
3. Run database migrations if any
4. Restart the server

---

**Happy coding! 🚀**
