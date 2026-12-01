// Run this script from the backend folder:
//   $env:SEED_CUSTOMER_USERNAME = "existing-customer-username"
//   npm run seed:order
// In a shared PowerShell terminal, clear the variable afterward with:
//   Remove-Item Env:SEED_CUSTOMER_USERNAME
// The script requires an existing customer account and at least one seeded menu item.
import { createHash } from "node:crypto";
import {
  GetCommand,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamodb, TABLE_NAME } from "../src/utils/dynamodb.mts";

const customerUsername = process.env.SEED_CUSTOMER_USERNAME?.trim();

if (!customerUsername) {
  throw new Error("Set SEED_CUSTOMER_USERNAME to an existing customer username.");
}

const seedOrder = async () => {
  const customerResult = await dynamodb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: `USER:${customerUsername}`,
        SK: "PROFILE",
      },
      ProjectionExpression: "#username, #role",
      ExpressionAttributeNames: {
        "#username": "username",
        "#role": "role",
      },
    }),
  );
  if (
    customerResult.Item?.username !== customerUsername ||
    customerResult.Item?.role !== "customer"
  ) {
    throw new Error(`"${customerUsername}" is not an existing customer account.`);
  }

  const menuResult = await dynamodb.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "GSI1PK = :menu",
      ExpressionAttributeNames: {
        "#title": "title",
      },
      ExpressionAttributeValues: {
        ":menu": "MENU",
      },
      ProjectionExpression: "itemId, #title, price",
      Limit: 1,
    }),
  );
  const menuItem = menuResult.Items?.[0];
  if (
    typeof menuItem?.itemId !== "string" ||
    typeof menuItem.title !== "string" ||
    typeof menuItem.price !== "number"
  ) {
    throw new Error("No valid menu item was found in DynamoDB.");
  }

  const itemPrice = Math.round(menuItem.price * 100);
  if (!Number.isSafeInteger(itemPrice) || itemPrice <= 0) {
    throw new Error(`Menu item "${menuItem.itemId}" has an invalid price.`);
  }

  const orderId = `test-order-${createHash("sha256")
    .update(customerUsername)
    .digest("hex")
    .slice(0, 12)}`;
  const createdAt = new Date().toISOString();
  const order = {
    PK: `ORDER:${orderId}`,
    SK: "ORDER",
    GSI1PK: `CUSTOMER:${customerUsername}`,
    GSI1SK: `ORDER#${createdAt}#${orderId}`,
    entityType: "ORDER",
    orderId,
    customerUsername,
    items: [
      {
        id: menuItem.itemId,
        name: menuItem.title,
        price: itemPrice,
        quantity: 1,
      },
    ],
    totalPrice: itemPrice,
    status: "pending",
    createdAt,
    updatedAt: createdAt,
  };

  try {
    await dynamodb.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: order,
        ConditionExpression: "attribute_not_exists(PK)",
      }),
    );
    console.log(
      `Created ${order.orderId} for ${customerUsername}: ${menuItem.title} (${itemPrice} öre).`,
    );
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "ConditionalCheckFailedException") {
      throw error;
    }

    const existing = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { PK: order.PK, SK: order.SK },
        ProjectionExpression: "entityType, customerUsername, #status",
        ExpressionAttributeNames: { "#status": "status" },
      }),
    );
    if (
      existing.Item?.entityType !== "ORDER" ||
      existing.Item?.customerUsername !== customerUsername
    ) {
      throw new Error(`Cannot safely reuse existing item ${order.PK}.`);
    }
    console.log(
      `Order ${order.orderId} already exists with status "${existing.Item.status}"; left unchanged.`,
    );
  }
};

await seedOrder();
