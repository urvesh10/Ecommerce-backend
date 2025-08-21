# Database Setup with Docker Compose

## Prerequisites
- Docker and Docker Compose installed on your machine
- Node.js and npm installed

## Quick Start

1. **Start the MySQL database:**
   ```bash
   docker-compose up -d
   ```

2. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

3. **Create your environment file:**
   ```bash
   cp .env.example .env
   ```
   
   Update the `.env` file with your specific values (JWT secret, AWS credentials, etc.)

4. **Start the application:**
   ```bash
   npm run dev
   ```

## Database Access

- **MySQL Database:**
  - Host: `localhost`
  - Port: `3306`
  - Username: `root`
  - Password: `rootpassword`
  - Database: `ecommerce_db`

- **phpMyAdmin:**
  - URL: `http://localhost:8080`
  - Username: `root`
  - Password: `rootpassword`

## Docker Commands

- **Start services:** `docker-compose up -d`
- **Stop services:** `docker-compose down`
- **View logs:** `docker-compose logs -f`
- **Reset database:** `docker-compose down -v && docker-compose up -d`

## Environment Variables

The application will automatically connect to the Docker MySQL instance with these default settings:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=rootpassword
DB_NAME=ecommerce_db
```

## Troubleshooting

1. **Port conflicts:** If port 3306 or 8080 are already in use, modify the `docker-compose.yml` file to use different ports.

2. **Database connection issues:** Make sure Docker is running and the containers are up with `docker-compose ps`.

3. **Permission issues:** On Windows, you might need to run Docker Desktop as administrator.

## Data Persistence

The MySQL data is persisted in a Docker volume named `mysql_data`. This means your data will survive container restarts and updates.
