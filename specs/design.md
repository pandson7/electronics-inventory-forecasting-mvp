# Technical Design Document

## System Overview

The Electronics Inventory Demand Forecasting MVP is a cloud-native web application built on AWS services. The system uses machine learning algorithms to predict future demand for electronics products based on historical sales data, enabling optimized inventory management.

## Architecture

### High-Level Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Web Frontend  │────│   API Gateway    │────│  Lambda Functions│
│   (React SPA)   │    │                  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │                        │
                                │                        │
                       ┌──────────────────┐    ┌─────────────────┐
                       │   CloudFront     │    │   RDS MySQL     │
                       │   (CDN)          │    │   Database      │
                       └──────────────────┘    └─────────────────┘
                                                        │
                                               ┌─────────────────┐
                                               │   S3 Bucket     │
                                               │ (Data Storage)  │
                                               └─────────────────┘
```

### Component Details

#### Frontend Layer
- **Technology**: React.js with TypeScript
- **Hosting**: AWS S3 + CloudFront
- **Features**: 
  - Responsive dashboard for data visualization
  - File upload interface for historical data
  - Interactive charts using Chart.js
  - Product management interface

#### API Layer
- **Technology**: AWS API Gateway + Lambda Functions (Node.js)
- **Authentication**: AWS Cognito User Pools
- **Functions**:
  - Data ingestion and validation
  - Forecast generation
  - Product management CRUD operations
  - Report generation

#### Data Layer
- **Primary Database**: Amazon RDS MySQL (latest engine)
- **File Storage**: Amazon S3
- **Data Processing**: AWS Lambda + SageMaker (for ML models)

#### Machine Learning
- **Service**: Amazon SageMaker
- **Algorithms**: 
  - Time series forecasting (ARIMA, Prophet)
  - Linear regression for trend analysis
- **Model Storage**: S3 + SageMaker Model Registry

## Database Schema

### Products Table
```sql
CREATE TABLE products (
    product_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Sales History Table
```sql
CREATE TABLE sales_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id VARCHAR(50) NOT NULL,
    sale_date DATE NOT NULL,
    quantity_sold INT NOT NULL,
    revenue DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id),
    INDEX idx_product_date (product_id, sale_date)
);
```

### Forecasts Table
```sql
CREATE TABLE forecasts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id VARCHAR(50) NOT NULL,
    forecast_date DATE NOT NULL,
    predicted_demand INT NOT NULL,
    confidence_lower DECIMAL(5,2),
    confidence_upper DECIMAL(5,2),
    model_version VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(product_id),
    INDEX idx_product_forecast_date (product_id, forecast_date)
);
```

### Users Table
```sql
CREATE TABLE users (
    user_id VARCHAR(50) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role ENUM('admin', 'manager', 'viewer') DEFAULT 'viewer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);
```

## API Endpoints

### Authentication
- `POST /auth/login` - User authentication
- `POST /auth/logout` - User logout
- `GET /auth/profile` - Get user profile

### Products
- `GET /api/products` - List all products
- `POST /api/products` - Create new product
- `PUT /api/products/{id}` - Update product
- `DELETE /api/products/{id}` - Delete product

### Data Management
- `POST /api/data/upload` - Upload historical sales data
- `GET /api/data/history/{productId}` - Get sales history
- `DELETE /api/data/history/{id}` - Delete sales record

### Forecasting
- `POST /api/forecasts/generate` - Generate demand forecast
- `GET /api/forecasts/{productId}` - Get existing forecasts
- `GET /api/forecasts/accuracy` - Get model accuracy metrics

### Reports
- `GET /api/reports/export` - Export data and forecasts
- `GET /api/reports/dashboard` - Get dashboard summary data

## Security Considerations

### Authentication & Authorization
- AWS Cognito for user management
- JWT tokens for API authentication
- Role-based access control (RBAC)

### Data Protection
- Encryption at rest (RDS encryption)
- Encryption in transit (HTTPS/TLS)
- S3 bucket policies for secure file access
- VPC configuration for network isolation

### Input Validation
- Server-side validation for all API inputs
- File type and size restrictions for uploads
- SQL injection prevention using parameterized queries

## Performance Optimization

### Caching Strategy
- CloudFront for static content caching
- API Gateway caching for frequently accessed endpoints
- Database query optimization with proper indexing

### Scalability
- Lambda auto-scaling for compute resources
- RDS read replicas for read-heavy workloads
- S3 for unlimited file storage capacity

## Monitoring and Logging

### AWS Services
- CloudWatch for application monitoring
- CloudTrail for API audit logging
- X-Ray for distributed tracing

### Key Metrics
- API response times
- Forecast accuracy rates
- User activity patterns
- System resource utilization

## Deployment Strategy

### Infrastructure as Code
- AWS CDK (TypeScript) for resource provisioning
- Environment-specific configurations (dev, staging, prod)
- Automated resource cleanup and cost optimization

### CI/CD Pipeline
- Simple deployment using CDK deploy commands
- Environment variable management
- Database migration scripts

## Cost Optimization

### Resource Sizing
- Lambda functions with appropriate memory allocation
- RDS instance sizing based on expected load
- S3 storage classes for different data access patterns

### Monitoring
- AWS Cost Explorer integration
- Budget alerts for cost thresholds
- Resource utilization tracking
