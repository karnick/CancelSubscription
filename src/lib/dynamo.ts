import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

let docClientSingleton: DynamoDBDocumentClient | null = null;

export function getDynamoDocClient(): DynamoDBDocumentClient {
  if (docClientSingleton) return docClientSingleton;
  const region =
    process.env.DYNAMO_REGION ||
    process.env.AWS_REGION ||
    process.env.AWS_DEFAULT_REGION ||
    "us-east-1";
  const client = new DynamoDBClient({ region });
  docClientSingleton = DynamoDBDocumentClient.from(client, {
    marshallOptions: { removeUndefinedValues: true },
  });
  return docClientSingleton;
}

export const subscribersTableName = process.env.SUBSCRIBERS_TABLE || "Subscribers-dev";


