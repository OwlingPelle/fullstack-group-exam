import { randomUUID } from "node:crypto";
import {
  BatchGetCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import createError from "http-errors";
import { dynamodb, TABLE_NAME } from "../utils/dynamodb.mjs";
import { publishOrderUpdate } from "./orderEvents.mjs";

export const ORDER_STATUSES = [
  "pending",
  "received",
  "on the way",
  "delivered",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderLine {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderRecord {
  orderId: string;
  customerUsername: string;
  items: OrderLine[];
  totalPrice: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

interface CartLine {
  id: string;
  quantity: number;
}

const isOrderStatus = (status: unknown): status is OrderStatus =>
  typeof status === "string" &&
  ORDER_STATUSES.includes(status as OrderStatus);

const toOrderRecord = (item: Record<string, unknown>): OrderRecord => {
  if (
    typeof item.orderId !== "string" ||
    typeof item.customerUsername !== "string" ||
    !Array.isArray(item.items) ||
    typeof item.totalPrice !== "number" ||
    !isOrderStatus(item.status) ||
    typeof item.createdAt !== "string" ||
    typeof item.updatedAt !== "string"
  ) {
    throw new Error("Stored order record is invalid");
  }
  const items = item.items.map((line): OrderLine => {
    if (
      typeof line !== "object" ||
      line === null ||
      !("id" in line) ||
      typeof line.id !== "string" ||
      !("name" in line) ||
      typeof line.name !== "string" ||
      !("price" in line) ||
      typeof line.price !== "number" ||
      !("quantity" in line) ||
      typeof line.quantity !== "number"
    ) {
      throw new Error("Stored order item is invalid");
    }
    return {
      id: line.id,
      name: line.name,
      price: line.price,
      quantity: line.quantity,
    };
  });
  return {
    orderId: item.orderId,
    customerUsername: item.customerUsername,
    items,
    totalPrice: item.totalPrice,
    status: item.status,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
};

const resolveCartItems = async (cart: CartLine[]): Promise<OrderLine[]> => {
  if (cart.length === 0 || cart.length > 100) {
    throw createError(400, "The order must contain between 1 and 100 products");
  }

  const quantities = new Map<string, number>();
  for (const line of cart) {
    if (
      typeof line.id !== "string" ||
      !line.id.trim() ||
      !Number.isSafeInteger(line.quantity) ||
      line.quantity <= 0
    ) {
      throw createError(400, "Invalid product ID or quantity");
    }
    const quantity = (quantities.get(line.id) ?? 0) + line.quantity;
    if (!Number.isSafeInteger(quantity)) {
      throw createError(400, "Invalid total quantity");
    }
    quantities.set(line.id, quantity);
  }

  const ids = [...quantities.keys()];
  const result = await dynamodb.send(
    new BatchGetCommand({
      RequestItems: {
        [TABLE_NAME]: {
          Keys: ids.map((id) => ({
            PK: `MENUITEM#${id}`,
            SK: "METADATA",
          })),
        },
      },
    }),
  );
  if ((result.UnprocessedKeys?.[TABLE_NAME]?.Keys?.length ?? 0) > 0) {
    throw createError(503, "Menu items could not be loaded. Please try again.");
  }

  const products = result.Responses?.[TABLE_NAME] ?? [];
  const items = ids.map((id): OrderLine => {
    const product = products.find((entry) => entry.itemId === id);
    if (!product) {
      throw createError(400, `Menu item "${id}" is no longer available`);
    }
    if (
      typeof product.title !== "string" ||
      !product.title.trim() ||
      typeof product.price !== "number" ||
      !Number.isFinite(product.price) ||
      product.price <= 0
    ) {
      throw createError(400, `Menu item "${id}" has invalid details`);
    }
    const price = Math.round(product.price * 100);
    if (!Number.isSafeInteger(price) || price <= 0) {
      throw createError(400, `Menu item "${id}" has an invalid price`);
    }
    const quantity = quantities.get(id);
    if (quantity === undefined) {
      throw new Error("Order quantity lookup became inconsistent");
    }
    return {
      id,
      name: product.title,
      price,
      quantity,
    };
  });

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  if (!Number.isSafeInteger(total)) {
    throw createError(400, "The order total is too large");
  }
  return items;
};

export const createOrder = async (
  customerUsername: string,
  cart: CartLine[],
): Promise<OrderRecord> => {
  const items = await resolveCartItems(cart);
  const createdAt = new Date().toISOString();
  const order: OrderRecord = {
    orderId: randomUUID(),
    customerUsername,
    items,
    totalPrice: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    status: "pending",
    createdAt,
    updatedAt: createdAt,
  };
  await dynamodb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `ORDER:${order.orderId}`,
        SK: "METADATA",
        GSI1PK: `CUSTOMER:${customerUsername}`,
        GSI1SK: `ORDER#${createdAt}#${order.orderId}`,
        entityType: "ORDER",
        ...order,
      },
      ConditionExpression: "attribute_not_exists(PK)",
    }),
  );
  return order;
};

export const getCustomerOrders = async (
  customerUsername: string,
): Promise<OrderRecord[]> => {
  const result = await dynamodb.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "GSI1PK = :customer AND begins_with(GSI1SK, :order)",
      ExpressionAttributeValues: {
        ":customer": `CUSTOMER:${customerUsername}`,
        ":order": "ORDER#",
      },
      ScanIndexForward: false,
    }),
  );
  return (result.Items ?? []).map((item) =>
    toOrderRecord(item as Record<string, unknown>),
  );
};

export const getStaffOrders = async (): Promise<OrderRecord[]> => {
  const result: OrderRecord[] = [];
  let lastEvaluatedKey: Record<string, unknown> | undefined;
  do {
    const page = await dynamodb.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: "#entityType = :order AND #sk = :metadata",
        ProjectionExpression:
          "PK, SK, GSI1PK, GSI1SK, #entityType, orderId, customerUsername, #items, totalPrice, #status, createdAt, updatedAt",
        ExpressionAttributeNames: {
          "#entityType": "entityType",
          "#items": "items",
          "#status": "status",
          "#sk": "SK",
        },
        ExpressionAttributeValues: {
          ":order": "ORDER",
          ":metadata": "METADATA",
        },
        ...(lastEvaluatedKey ? { ExclusiveStartKey: lastEvaluatedKey } : {}),
      }),
    );
    for (const item of page.Items ?? []) {
      result.push(toOrderRecord(item as Record<string, unknown>));
    }
    lastEvaluatedKey = page.LastEvaluatedKey;
  } while (lastEvaluatedKey);

  return result.sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );
};

export const updateOrderStatus = async (
  orderId: string,
  nextStatus: OrderStatus,
): Promise<OrderRecord> => {
  const key = { PK: `ORDER:${orderId}`, SK: "METADATA" };
  const currentResult = await dynamodb.send(
    new GetCommand({ TableName: TABLE_NAME, Key: key }),
  );
  if (!currentResult.Item) {
    throw createError(404, "Order not found");
  }

  const current = toOrderRecord(currentResult.Item as Record<string, unknown>);
  const currentIndex = ORDER_STATUSES.indexOf(current.status);
  if (ORDER_STATUSES[currentIndex + 1] !== nextStatus) {
    throw createError(409, "Order status can only move to the next step");
  }

  const updatedAt = new Date().toISOString();
  let result;
  try {
    result = await dynamodb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: key,
        UpdateExpression: "SET #status = :nextStatus, updatedAt = :updatedAt",
        ConditionExpression: "#status = :currentStatus",
        ExpressionAttributeNames: { "#status": "status" },
        ExpressionAttributeValues: {
          ":nextStatus": nextStatus,
          ":currentStatus": current.status,
          ":updatedAt": updatedAt,
        },
        ReturnValues: "ALL_NEW",
      }),
    );
  } catch (error) {
    if (error instanceof Error && error.name === "ConditionalCheckFailedException") {
      throw createError(409, "Order was updated by another staff member");
    }
    throw error;
  }

  if (!result.Attributes) {
    throw new Error("Updated order was not returned by DynamoDB");
  }
  const updatedOrder = toOrderRecord(
    result.Attributes as Record<string, unknown>,
  );
  await publishOrderUpdate(updatedOrder);
  return updatedOrder;
};

