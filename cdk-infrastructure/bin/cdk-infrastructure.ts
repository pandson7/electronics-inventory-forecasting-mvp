#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { ElectronicsInventoryForecastingStack } from '../lib/cdk-infrastructure-stack';

const app = new cdk.App();
new ElectronicsInventoryForecastingStack(app, 'ElectronicsInventoryForecastingStack-101820251826', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
});