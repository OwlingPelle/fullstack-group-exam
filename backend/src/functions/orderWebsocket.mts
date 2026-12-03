import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { TransactWriteCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { dynamodb, TABLE_NAME } from "../utils/dynamodb.mjs";
import { verifyOrderTrackingToken } from "../utils/jwt.mjs";

const response = (statusCode: number): APIGatewayProxyResult => ({
  statusCode,
  body: "",
});

export const connectHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    const token = event.queryStringParameters?.token;
    const connectionId = event.requestContext.connectionId;
    const domainName = event.requestContext.domainName;
    const stage = event.requestContext.stage;
    if (!token || !connectionId || !domainName || !stage) {
      return response(401);
    }
    const { username } = verifyOrderTrackingToken(token);
    const expiresAt = Math.floor(Date.now() / 1000) + 600;
    await dynamodb.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: TABLE_NAME,
              Item: {
                PK: `WS_CONNECTION:${connectionId}`,
                SK: "CONNECTION",
                username,
                connectionId,
                expiresAt,
              },
              ConditionExpression: "attribute_not_exists(PK)",
            },
          },
          {
            Put: {
              TableName: TABLE_NAME,
              Item: {
                PK: `CUSTOMER:${username}`,
                SK: `CONNECTION#${connectionId}`,
                username,
                connectionId,
                domainName,
                stage,
                expiresAt,
              },
              ConditionExpression: "attribute_not_exists(PK)",
            },
          },
        ],
      }),
    );
    return response(200);
  } catch (error) {
    console.error("Could not establish order tracking connection:", error);
    const statusCode =
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      error.statusCode === 401
        ? 401
        : 500;
    return response(statusCode);
  }
};

export const disconnectHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  const connectionId = event.requestContext.connectionId;
  if (!connectionId) return response(400);

  try {
    const record = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { PK: `WS_CONNECTION:${connectionId}`, SK: "CONNECTION" },
      }),
    );
    if (typeof record.Item?.username === "string") {
      await dynamodb.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Delete: {
                TableName: TABLE_NAME,
                Key: {
                  PK: `CUSTOMER:${record.Item.username}`,
                  SK: `CONNECTION#${connectionId}`,
                },
              },
            },
            {
              Delete: {
                TableName: TABLE_NAME,
                Key: {
                  PK: `WS_CONNECTION:${connectionId}`,
                  SK: "CONNECTION",
                },
              },
            },
          ],
        }),
      );
    }
    return response(200);
  } catch (error) {
    console.error("Could not remove order tracking connection:", error);
    return response(500);
  }
};

export const defaultHandler = async (): Promise<APIGatewayProxyResult> =>
  response(400);
