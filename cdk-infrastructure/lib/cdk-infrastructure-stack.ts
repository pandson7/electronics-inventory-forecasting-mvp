import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

export class ElectronicsInventoryForecastingStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '101820251826';
    
    // S3 Bucket for data storage
    const dataBucket = new s3.Bucket(this, `ForecastingDataBucket-${suffix}`, {
      bucketName: `electronics-forecasting-data-${suffix}`,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      versioned: true,
      cors: [{
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.POST, s3.HttpMethods.PUT],
        allowedOrigins: ['*'],
        allowedHeaders: ['*']
      }]
    });

    // DynamoDB Tables (using provisioned billing mode as required)
    const productsTable = new dynamodb.Table(this, `ProductsTable-${suffix}`, {
      tableName: `products-${suffix}`,
      partitionKey: { name: 'product_id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    const salesHistoryTable = new dynamodb.Table(this, `SalesHistoryTable-${suffix}`, {
      tableName: `sales-history-${suffix}`,
      partitionKey: { name: 'product_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'sale_date', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    const forecastsTable = new dynamodb.Table(this, `ForecastsTable-${suffix}`, {
      tableName: `forecasts-${suffix}`,
      partitionKey: { name: 'product_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'forecast_date', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    // Cognito User Pool
    const userPool = new cognito.UserPool(this, `ForecastingUserPool-${suffix}`, {
      userPoolName: `electronics-forecasting-users-${suffix}`,
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true
      }
    });

    const userPoolClient = new cognito.UserPoolClient(this, `ForecastingUserPoolClient-${suffix}`, {
      userPool,
      generateSecret: false,
      authFlows: {
        userPassword: true,
        userSrp: true
      }
    });

    // Lambda execution role
    const lambdaRole = new iam.Role(this, `ForecastingLambdaRole-${suffix}`, {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')
      ],
      inlinePolicies: {
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                'dynamodb:GetItem',
                'dynamodb:PutItem',
                'dynamodb:UpdateItem',
                'dynamodb:DeleteItem',
                'dynamodb:Query',
                'dynamodb:Scan'
              ],
              resources: [
                productsTable.tableArn,
                salesHistoryTable.tableArn,
                forecastsTable.tableArn
              ]
            })
          ]
        }),
        BedrockAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                'bedrock:InvokeModel',
                'bedrock:InvokeModelWithResponseStream'
              ],
              resources: [
                'arn:aws:bedrock:*:*:inference-profile/global.anthropic.claude-sonnet-4-20250514-v1:0',
                'arn:aws:bedrock:*::foundation-model/anthropic.claude-sonnet-4-20250514-v1:0'
              ]
            })
          ]
        }),
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
              resources: [`${dataBucket.bucketArn}/*`]
            })
          ]
        })
      }
    });

    // Lambda Functions
    const productManagementFunction = new lambda.Function(this, `ProductManagementFunction-${suffix}`, {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
        const { DynamoDBDocumentClient, GetCommand, ScanCommand, PutCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
        
        const client = new DynamoDBClient({});
        const dynamodb = DynamoDBDocumentClient.from(client);
        
        exports.handler = async (event) => {
          try {
            const { httpMethod, pathParameters, body } = event;
            const tableName = process.env.PRODUCTS_TABLE;
            
            switch (httpMethod) {
              case 'GET':
                if (pathParameters?.id) {
                  const result = await dynamodb.send(new GetCommand({
                    TableName: tableName,
                    Key: { product_id: pathParameters.id }
                  }));
                  return { 
                    statusCode: 200, 
                    headers: { 'Access-Control-Allow-Origin': '*' },
                    body: JSON.stringify(result.Item || {}) 
                  };
                } else {
                  const result = await dynamodb.send(new ScanCommand({ TableName: tableName }));
                  return { 
                    statusCode: 200, 
                    headers: { 'Access-Control-Allow-Origin': '*' },
                    body: JSON.stringify(result.Items) 
                  };
                }
              
              case 'POST':
                const newProduct = JSON.parse(body);
                await dynamodb.send(new PutCommand({
                  TableName: tableName,
                  Item: {
                    ...newProduct,
                    created_at: new Date().toISOString()
                  }
                }));
                return { 
                  statusCode: 201, 
                  headers: { 'Access-Control-Allow-Origin': '*' },
                  body: JSON.stringify({ message: 'Product created' }) 
                };
              
              case 'PUT':
                const updatedProduct = JSON.parse(body);
                await dynamodb.send(new UpdateCommand({
                  TableName: tableName,
                  Key: { product_id: pathParameters.id },
                  UpdateExpression: 'SET #name = :name, category = :category, price = :price, updated_at = :updated_at',
                  ExpressionAttributeNames: { '#name': 'name' },
                  ExpressionAttributeValues: {
                    ':name': updatedProduct.name,
                    ':category': updatedProduct.category,
                    ':price': updatedProduct.price,
                    ':updated_at': new Date().toISOString()
                  }
                }));
                return { 
                  statusCode: 200, 
                  headers: { 'Access-Control-Allow-Origin': '*' },
                  body: JSON.stringify({ message: 'Product updated' }) 
                };
              
              case 'DELETE':
                await dynamodb.send(new DeleteCommand({
                  TableName: tableName,
                  Key: { product_id: pathParameters.id }
                }));
                return { 
                  statusCode: 200, 
                  headers: { 'Access-Control-Allow-Origin': '*' },
                  body: JSON.stringify({ message: 'Product deleted' }) 
                };
              
              default:
                return { 
                  statusCode: 405, 
                  headers: { 'Access-Control-Allow-Origin': '*' },
                  body: JSON.stringify({ error: 'Method not allowed' }) 
                };
            }
          } catch (error) {
            return { 
              statusCode: 500, 
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ error: error.message }) 
            };
          }
        };
      `),
      environment: {
        PRODUCTS_TABLE: productsTable.tableName
      },
      role: lambdaRole
    });

    const dataUploadFunction = new lambda.Function(this, `DataUploadFunction-${suffix}`, {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
        const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');
        const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
        
        const dynamoClient = new DynamoDBClient({});
        const dynamodb = DynamoDBDocumentClient.from(dynamoClient);
        const s3 = new S3Client({});
        
        exports.handler = async (event) => {
          try {
            const { body } = event;
            const { fileName, fileContent } = JSON.parse(body);
            
            // Store file in S3
            await s3.send(new PutObjectCommand({
              Bucket: process.env.BUCKET_NAME,
              Key: \`uploads/\${fileName}\`,
              Body: Buffer.from(fileContent, 'base64'),
              ContentType: 'text/csv'
            }));
            
            // Parse CSV and insert into DynamoDB
            const csvData = Buffer.from(fileContent, 'base64').toString();
            const rows = csvData.split('\\n').slice(1); // Skip header
            
            for (const row of rows) {
              if (row.trim()) {
                const [productId, saleDate, quantitySold, revenue] = row.split(',');
                await dynamodb.send(new PutCommand({
                  TableName: process.env.SALES_HISTORY_TABLE,
                  Item: {
                    product_id: productId.trim(),
                    sale_date: saleDate.trim(),
                    quantity_sold: parseInt(quantitySold),
                    revenue: parseFloat(revenue),
                    created_at: new Date().toISOString()
                  }
                }));
              }
            }
            
            return { 
              statusCode: 200, 
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ message: 'Data uploaded successfully' }) 
            };
          } catch (error) {
            return { 
              statusCode: 500, 
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ error: error.message }) 
            };
          }
        };
      `),
      environment: {
        BUCKET_NAME: dataBucket.bucketName,
        SALES_HISTORY_TABLE: salesHistoryTable.tableName
      },
      role: lambdaRole
    });

    const forecastingFunction = new lambda.Function(this, `ForecastingFunction-${suffix}`, {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      timeout: cdk.Duration.seconds(30),
      code: lambda.Code.fromInline(`
        const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
        const { DynamoDBDocumentClient, QueryCommand, PutCommand } = require('@aws-sdk/lib-dynamodb');
        
        const client = new DynamoDBClient({});
        const dynamodb = DynamoDBDocumentClient.from(client);
        
        exports.handler = async (event) => {
          try {
            const { productId } = JSON.parse(event.body);
            
            // Get historical data
            const salesResult = await dynamodb.send(new QueryCommand({
              TableName: process.env.SALES_HISTORY_TABLE,
              KeyConditionExpression: 'product_id = :productId',
              ExpressionAttributeValues: {
                ':productId': productId
              },
              ScanIndexForward: true
            }));
            
            if (salesResult.Items.length < 7) {
              return { 
                statusCode: 400, 
                headers: { 'Access-Control-Allow-Origin': '*' },
                body: JSON.stringify({ error: 'Insufficient historical data' }) 
              };
            }
            
            // Simple moving average forecast
            const recentSales = salesResult.Items.slice(-7).map(item => item.quantity_sold);
            const avgDemand = recentSales.reduce((a, b) => a + b, 0) / recentSales.length;
            
            // Generate 30-day forecast
            const forecasts = [];
            const today = new Date();
            
            for (let i = 1; i <= 30; i++) {
              const forecastDate = new Date(today);
              forecastDate.setDate(today.getDate() + i);
              const dateStr = forecastDate.toISOString().split('T')[0];
              
              const variation = (Math.random() - 0.5) * 0.2; // ±10% variation
              const predictedDemand = Math.round(avgDemand * (1 + variation));
              
              const forecastItem = {
                product_id: productId,
                forecast_date: dateStr,
                predicted_demand: predictedDemand,
                confidence_lower: Math.round(predictedDemand * 0.8),
                confidence_upper: Math.round(predictedDemand * 1.2),
                model_version: 'simple-ma-v1',
                created_at: new Date().toISOString()
              };
              
              forecasts.push({
                date: dateStr,
                predicted_demand: predictedDemand,
                confidence_lower: Math.round(predictedDemand * 0.8),
                confidence_upper: Math.round(predictedDemand * 1.2)
              });
              
              // Store forecast in DynamoDB
              await dynamodb.send(new PutCommand({
                TableName: process.env.FORECASTS_TABLE,
                Item: forecastItem
              }));
            }
            
            return { 
              statusCode: 200, 
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ forecasts }) 
            };
          } catch (error) {
            return { 
              statusCode: 500, 
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ error: error.message }) 
            };
          }
        };
      `),
      environment: {
        SALES_HISTORY_TABLE: salesHistoryTable.tableName,
        FORECASTS_TABLE: forecastsTable.tableName
      },
      role: lambdaRole
    });

    // Database initialization function
    const dbInitFunction = new lambda.Function(this, `DBInitFunction-${suffix}`, {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
        const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');
        
        const client = new DynamoDBClient({});
        const dynamodb = DynamoDBDocumentClient.from(client);
        
        exports.handler = async (event) => {
          try {
            // Insert sample products
            const products = [
              { product_id: 'PHONE001', name: 'Smartphone Pro', category: 'Mobile Phones', price: 899.99 },
              { product_id: 'LAPTOP001', name: 'Gaming Laptop', category: 'Computers', price: 1299.99 },
              { product_id: 'TABLET001', name: 'Tablet Air', category: 'Tablets', price: 599.99 },
              { product_id: 'WATCH001', name: 'Smart Watch', category: 'Wearables', price: 299.99 },
              { product_id: 'HEADPHONE001', name: 'Wireless Headphones', category: 'Audio', price: 199.99 }
            ];
            
            for (const product of products) {
              try {
                await dynamodb.send(new PutCommand({
                  TableName: process.env.PRODUCTS_TABLE,
                  Item: { ...product, created_at: new Date().toISOString() },
                  ConditionExpression: 'attribute_not_exists(product_id)'
                }));
              } catch (err) {
                // Ignore if already exists
              }
            }
            
            // Insert sample sales history
            const today = new Date();
            for (let i = 30; i >= 0; i--) {
              const saleDate = new Date(today);
              saleDate.setDate(today.getDate() - i);
              const dateStr = saleDate.toISOString().split('T')[0];
              
              for (const product of products) {
                const quantity = Math.floor(Math.random() * 20) + 5;
                try {
                  await dynamodb.send(new PutCommand({
                    TableName: process.env.SALES_HISTORY_TABLE,
                    Item: {
                      product_id: product.product_id,
                      sale_date: dateStr,
                      quantity_sold: quantity,
                      revenue: quantity * product.price,
                      created_at: new Date().toISOString()
                    },
                    ConditionExpression: 'attribute_not_exists(product_id) AND attribute_not_exists(sale_date)'
                  }));
                } catch (err) {
                  // Ignore if already exists
                }
              }
            }
            
            return {
              statusCode: 200,
              body: JSON.stringify({ message: 'Database initialized successfully' })
            };
          } catch (error) {
            console.error('Database initialization error:', error);
            return {
              statusCode: 500,
              body: JSON.stringify({ error: error.message })
            };
          }
        };
      `),
      environment: {
        PRODUCTS_TABLE: productsTable.tableName,
        SALES_HISTORY_TABLE: salesHistoryTable.tableName
      },
      role: lambdaRole,
      timeout: cdk.Duration.minutes(5)
    });

    // API Gateway
    const api = new apigateway.RestApi(this, `ForecastingAPI-${suffix}`, {
      restApiName: `electronics-forecasting-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization']
      }
    });

    // API Resources
    const productsResource = api.root.addResource('products');
    productsResource.addMethod('GET', new apigateway.LambdaIntegration(productManagementFunction));
    productsResource.addMethod('POST', new apigateway.LambdaIntegration(productManagementFunction));

    const productResource = productsResource.addResource('{id}');
    productResource.addMethod('GET', new apigateway.LambdaIntegration(productManagementFunction));
    productResource.addMethod('PUT', new apigateway.LambdaIntegration(productManagementFunction));
    productResource.addMethod('DELETE', new apigateway.LambdaIntegration(productManagementFunction));

    const dataResource = api.root.addResource('data');
    const uploadResource = dataResource.addResource('upload');
    uploadResource.addMethod('POST', new apigateway.LambdaIntegration(dataUploadFunction));

    const forecastsResource = api.root.addResource('forecasts');
    const generateResource = forecastsResource.addResource('generate');
    generateResource.addMethod('POST', new apigateway.LambdaIntegration(forecastingFunction));

    const initResource = api.root.addResource('init');
    initResource.addMethod('POST', new apigateway.LambdaIntegration(dbInitFunction));

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', { value: api.url });
    new cdk.CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
    new cdk.CfnOutput(this, 'UserPoolClientId', { value: userPoolClient.userPoolClientId });
    new cdk.CfnOutput(this, 'DataBucketName', { value: dataBucket.bucketName });
  }
}
