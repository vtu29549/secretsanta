import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
  DeleteCommand,
  BatchWriteCommand,
  TransactWriteCommand
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
export const ddb = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true }
});

export const TABLE = process.env.TABLE_NAME || 'SecretSantaSorted';

export { GetCommand, PutCommand, QueryCommand, UpdateCommand, DeleteCommand, BatchWriteCommand, TransactWriteCommand };

export async function getItem(key) {
  const res = await ddb.send(new GetCommand({ TableName: TABLE, Key: key }));
  return res.Item || null;
}

export async function putItem(item, conditionExpression, expressionAttributeNames, expressionAttributeValues) {
  const params = { TableName: TABLE, Item: item };
  if (conditionExpression) {
    params.ConditionExpression = conditionExpression;
    if (expressionAttributeNames) params.ExpressionAttributeNames = expressionAttributeNames;
    if (expressionAttributeValues) params.ExpressionAttributeValues = expressionAttributeValues;
  }
  return ddb.send(new PutCommand(params));
}

export async function queryAll(params) {
  const items = [];
  let ExclusiveStartKey;
  do {
    const res = await ddb.send(new QueryCommand({ ...params, TableName: TABLE, ExclusiveStartKey }));
    items.push(...(res.Items || []));
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}

export async function deleteItem(key, conditionExpression, expressionAttributeValues) {
  const params = { TableName: TABLE, Key: key };
  if (conditionExpression) {
    params.ConditionExpression = conditionExpression;
    if (expressionAttributeValues) params.ExpressionAttributeValues = expressionAttributeValues;
  }
  return ddb.send(new DeleteCommand(params));
}

export async function updateItem(params) {
  return ddb.send(new UpdateCommand({ TableName: TABLE, ...params }));
}

export async function transactWrite(items) {
  // DynamoDB TransactWrite supports up to 100 items
  return ddb.send(new TransactWriteCommand({ TransactItems: items }));
}
