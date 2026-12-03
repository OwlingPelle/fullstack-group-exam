import { DynamoDB } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocument } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDB({
    region: process.env.AWS_REGION || "eu-north-1",
});

export const db = DynamoDBDocument.from(client);
export const TABLE_NAME = process.env.TABLE_NAME || "cantina-db";
