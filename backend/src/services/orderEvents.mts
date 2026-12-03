import {
  ApiGatewayManagementApiClient,
  PostToConnectionCommand,
} from "@aws-sdk/client-apigatewaymanagementapi";
import { QueryCommand, TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import createError from "http-errors";
import type { OrderRecord } from "./orders.mjs";
import { dynamodb, TABLE_NAME } from "../utils/dynamodb.mjs";

export const publishOrderUpdate = async (order: OrderRecord): Promise<void> => {
  const result = await dynamodb.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :customer AND begins_with(SK, :connection)",
      ExpressionAttributeValues: {
        ":customer": `CUSTOMER:${order.customerUsername}`,
        ":connection": "CONNECTION#",
      },
      ProjectionExpression: "#connectionId, #domainName, #stage",
      ExpressionAttributeNames: {
        "#connectionId": "connectionId",
        "#domainName": "domainName",
        "#stage": "stage",
      },
    }),
  );

  await Promise.all(
    (result.Items ?? []).map(async (item) => {
      if (
        typeof item.connectionId !== "string" ||
        typeof item.domainName !== "string" ||
        typeof item.stage !== "string"
      ) {
        throw new Error("Stored WebSocket connection record is invalid");
      }

      const client = new ApiGatewayManagementApiClient({
        endpoint: `https://${item.domainName}/${item.stage}`,
      });
      try {
        await client.send(
          new PostToConnectionCommand({
            ConnectionId: item.connectionId,
            Data: Buffer.from(JSON.stringify({ type: "order.status", order })),
          }),
        );
      } catch (error) {
        if (
          typeof error === "object" &&
          error !== null &&
          "$metadata" in error &&
          typeof error.$metadata === "object" &&
          error.$metadata !== null &&
          "httpStatusCode" in error.$metadata &&
          error.$metadata.httpStatusCode === 410
        ) {
          await dynamodb.send(
            new TransactWriteCommand({
              TransactItems: [
                {
                  Delete: {
                    TableName: TABLE_NAME,
                    Key: {
                      PK: `CUSTOMER:${order.customerUsername}`,
                      SK: `CONNECTION#${item.connectionId}`,
                    },
                  },
                },
                {
                  Delete: {
                    TableName: TABLE_NAME,
                    Key: {
                      PK: `WS_CONNECTION:${item.connectionId}`,
                      SK: "CONNECTION",
                    },
                  },
                },
              ],
            }),
          );
          return;
        }
        throw createError(
          502,
          error instanceof Error ? error.message : "Could not publish order update",
        );
      } finally {
        client.destroy();
      }
    }),
  );
};
