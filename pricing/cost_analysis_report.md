# Electronics Inventory Demand Forecasting MVP Cost Analysis Estimate Report

## Service Overview

Electronics Inventory Demand Forecasting MVP is a fully managed, serverless service that allows you to This project uses multiple AWS services.. This service follows a pay-as-you-go pricing model, making it cost-effective for various workloads.

## Pricing Model

This cost analysis estimate is based on the following pricing model:
- **ON DEMAND** pricing (pay-as-you-go) unless otherwise specified
- Standard service configurations without reserved capacity or savings plans
- No caching or optimization techniques applied

## Assumptions

- MVP deployment with moderate usage patterns
- Standard ON DEMAND pricing model for all services
- US East (N. Virginia) region deployment
- Single-AZ RDS deployment for cost optimization
- Basic Lambda functions with 512MB memory allocation
- Standard S3 storage class for data and model storage
- CloudFront distribution for global content delivery
- SageMaker notebook instances for ML model development
- Cognito User Pools for authentication with basic tier

## Limitations and Exclusions

- Data transfer costs between regions
- Reserved Instance pricing discounts
- Spot Instance pricing for compute workloads
- Enterprise support costs
- Third-party integrations and licensing
- Development and testing environment costs
- Backup and disaster recovery additional costs
- Advanced security features and compliance tools

## Cost Breakdown

### Unit Pricing Details

| Service | Resource Type | Unit | Price | Free Tier |
|---------|--------------|------|-------|------------|
| AWS Lambda | Requests | request | $0.0000002 | First 12 months: 1M requests and 400,000 GB-seconds free |
| AWS Lambda | Compute | GB-second | $0.0000166667 | First 12 months: 1M requests and 400,000 GB-seconds free |
| Amazon RDS MySQL | Instance | hour | $0.017 | First 12 months: 750 hours of db.t2.micro and 20GB storage free |
| Amazon RDS MySQL | Storage | GB-month | $0.115 | First 12 months: 750 hours of db.t2.micro and 20GB storage free |
| Amazon S3 | Storage | GB-month (first 50TB) | $0.023 | First 12 months: 5GB storage, 20,000 GET requests, 2,000 PUT requests free |
| Amazon S3 | Get Requests | 1,000 requests | $0.0004 | First 12 months: 5GB storage, 20,000 GET requests, 2,000 PUT requests free |
| Amazon S3 | Put Requests | 1,000 requests | $0.005 | First 12 months: 5GB storage, 20,000 GET requests, 2,000 PUT requests free |
| Amazon API Gateway | Requests | million requests (first 333M) | $3.50 | First 12 months: 1M API calls free |
| Amazon CloudFront | Data Transfer | GB (first 10TB) | $0.085 | First 12 months: 50GB data transfer and 2M requests free |
| Amazon CloudFront | Requests | 10,000 requests | $0.75 | First 12 months: 50GB data transfer and 2M requests free |
| Amazon SageMaker | Notebook | hour for ml.t3.medium | $0.05 | First 2 months: 250 hours of ml.t2.medium notebook instance free |
| Amazon Cognito | Mau | MAU (first 50,000) | $0.0055 | First 50,000 MAUs free permanently |

### Cost Calculation

| Service | Usage | Calculation | Monthly Cost |
|---------|-------|-------------|-------------|
| AWS Lambda | Processing 100,000 requests per month with 512MB memory, 2-second average execution time (Requests: 100,000 requests, Compute: 100,000 requests × 2s × 0.5GB = 100,000 GB-seconds) | $0.0000002 × 100,000 requests + $0.0000166667 × 100,000 GB-seconds = $0.02 + $1.67 = $1.69 (after free tier: $0.02 + $1.00 = $1.02) | $2.08 |
| Amazon RDS MySQL | db.t3.micro Single-AZ instance running 24/7 with 20GB storage (Instance Hours: 730 hours per month, Storage: 20 GB) | $0.017 × 730 hours + $0.115 × 20GB = $12.41 + $2.30 = $14.71 (after free tier: $0.00 + $0.00 = $0.00 for first 12 months) | $12.78 |
| Amazon S3 | 50GB of data storage, 10,000 GET requests, 1,000 PUT requests per month (Storage: 50 GB, Get Requests: 10,000 requests, Put Requests: 1,000 requests) | $0.023 × 50GB + $0.0004 × 10 + $0.005 × 1 = $1.15 + $0.004 + $0.005 = $1.159 (after free tier: $1.035 + $0.00 + $0.00 = $1.04) | $1.38 |
| Amazon API Gateway | 100,000 REST API requests per month (Requests: 100,000 requests) | $3.50 × 0.1M requests = $0.35 (after free tier: $0.00 for first 12 months) | $0.35 |
| Amazon CloudFront | 10GB data transfer, 100,000 requests per month (Data Transfer: 10 GB, Requests: 100,000 requests) | $0.085 × 10GB + $0.75 × 10 = $0.85 + $7.50 = $8.35 (after free tier: $0.00 + $0.00 = $0.00 for first 12 months) | $1.20 |
| Amazon SageMaker | ml.t3.medium notebook instance running 40 hours per month for model development (Notebook Hours: 40 hours per month) | $0.05 × 40 hours = $2.00 (after free tier: $0.00 for first 2 months) | $2.00 |
| Amazon Cognito | 1,000 monthly active users with basic authentication (Monthly Active Users: 1,000 users) | $0.0055 × 1,000 MAUs = $5.50 (after free tier: $0.00 permanently) | $5.50 |
| **Total** | **All services** | **Sum of all calculations** | **$25.29/month** |

### Free Tier

Free tier information by service:
- **AWS Lambda**: First 12 months: 1M requests and 400,000 GB-seconds free
- **Amazon RDS MySQL**: First 12 months: 750 hours of db.t2.micro and 20GB storage free
- **Amazon S3**: First 12 months: 5GB storage, 20,000 GET requests, 2,000 PUT requests free
- **Amazon API Gateway**: First 12 months: 1M API calls free
- **Amazon CloudFront**: First 12 months: 50GB data transfer and 2M requests free
- **Amazon SageMaker**: First 2 months: 250 hours of ml.t2.medium notebook instance free
- **Amazon Cognito**: First 50,000 MAUs free permanently

## Cost Scaling with Usage

The following table illustrates how cost estimates scale with different usage levels:

| Service | Low Usage | Medium Usage | High Usage |
|---------|-----------|--------------|------------|
| AWS Lambda | $1/month | $2/month | $4/month |
| Amazon RDS MySQL | $6/month | $12/month | $25/month |
| Amazon S3 | $0/month | $1/month | $2/month |
| Amazon API Gateway | $0/month | $0/month | $0/month |
| Amazon CloudFront | $0/month | $1/month | $2/month |
| Amazon SageMaker | $1/month | $2/month | $4/month |
| Amazon Cognito | $2/month | $5/month | $11/month |

### Key Cost Factors

- **AWS Lambda**: Processing 100,000 requests per month with 512MB memory, 2-second average execution time
- **Amazon RDS MySQL**: db.t3.micro Single-AZ instance running 24/7 with 20GB storage
- **Amazon S3**: 50GB of data storage, 10,000 GET requests, 1,000 PUT requests per month
- **Amazon API Gateway**: 100,000 REST API requests per month
- **Amazon CloudFront**: 10GB data transfer, 100,000 requests per month
- **Amazon SageMaker**: ml.t3.medium notebook instance running 40 hours per month for model development
- **Amazon Cognito**: 1,000 monthly active users with basic authentication

## Projected Costs Over Time

The following projections show estimated monthly costs over a 12-month period based on different growth patterns:

Base monthly cost calculation:

| Service | Monthly Cost |
|---------|-------------|
| AWS Lambda | $2.08 |
| Amazon RDS MySQL | $12.78 |
| Amazon S3 | $1.38 |
| Amazon API Gateway | $0.35 |
| Amazon CloudFront | $1.20 |
| Amazon SageMaker | $2.00 |
| Amazon Cognito | $5.50 |
| **Total Monthly Cost** | **$25** |

| Growth Pattern | Month 1 | Month 3 | Month 6 | Month 12 |
|---------------|---------|---------|---------|----------|
| Steady | $25/mo | $25/mo | $25/mo | $25/mo |
| Moderate | $25/mo | $27/mo | $32/mo | $43/mo |
| Rapid | $25/mo | $30/mo | $40/mo | $72/mo |

* Steady: No monthly growth (1.0x)
* Moderate: 5% monthly growth (1.05x)
* Rapid: 10% monthly growth (1.1x)

## Detailed Cost Analysis

### Pricing Model

ON DEMAND


### Exclusions

- Data transfer costs between regions
- Reserved Instance pricing discounts
- Spot Instance pricing for compute workloads
- Enterprise support costs
- Third-party integrations and licensing
- Development and testing environment costs
- Backup and disaster recovery additional costs
- Advanced security features and compliance tools

### Recommendations

#### Immediate Actions

- Leverage AWS Free Tier benefits for the first 12 months to minimize initial costs
- Use db.t3.micro RDS instance for MVP to stay within free tier limits
- Implement CloudWatch monitoring to track usage and avoid unexpected charges
- Configure S3 lifecycle policies to automatically transition old data to cheaper storage classes
- Use Lambda provisioned concurrency only when needed to avoid unnecessary costs



## Cost Optimization Recommendations

### Immediate Actions

- Leverage AWS Free Tier benefits for the first 12 months to minimize initial costs
- Use db.t3.micro RDS instance for MVP to stay within free tier limits
- Implement CloudWatch monitoring to track usage and avoid unexpected charges

### Best Practices

- Regularly review costs with AWS Cost Explorer
- Consider reserved capacity for predictable workloads
- Implement automated scaling based on demand

## Conclusion

By following the recommendations in this report, you can optimize your Electronics Inventory Demand Forecasting MVP costs while maintaining performance and reliability. Regular monitoring and adjustment of your usage patterns will help ensure cost efficiency as your workload evolves.
