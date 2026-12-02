import type { APIGatewayProxyHandlerV2 } from "aws-lambda";
import middy from "@middy/core";
import httpErrorHandler from "@middy/http-error-handler";
import { z } from "zod";
import {
  authenticateUser,
  getAuthenticatedUsername,
  requireRole,
} from "../middlewares/authenticate.mjs";
import {
  createOrder,
  getCustomerOrders,
  getStaffOrders,
  ORDER_STATUSES,
  updateOrderStatus,
} from "../services/orders.mjs";
import { signOrderTrackingToken } from "../utils/jwt.mjs";

const cartSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().trim().min(1),
      quantity: z.number().int().positive().safe(),
    }),
  ).min(1).max(100),
});

const statusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

const respondError = (error: unknown, fallback: string) => {
  const statusCode =
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
      ? error.statusCode
      : 500;
  return {
    statusCode,
    body: JSON.stringify({
      message:
        statusCode < 500 && error instanceof Error ? error.message : fallback,
    }),
  };
};

const createOrderImpl: APIGatewayProxyHandlerV2 = async (event) => {
  if (!event.body) {
    return { statusCode: 400, body: JSON.stringify({ message: "Request body is required" }) };
  }
  let body: unknown;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ message: "Invalid JSON in request body" }) };
  }
  const parsed = cartSchema.safeParse(body);
  if (!parsed.success) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: parsed.error.issues[0]?.message ?? "Invalid order" }),
    };
  }
  try {
    const order = await createOrder(
      getAuthenticatedUsername(event),
      parsed.data.items,
    );
    return { statusCode: 201, body: JSON.stringify(order) };
  } catch (error) {
    console.error("Could not create order:", error);
    return respondError(error, "Could not create order");
  }
};

const getCustomerOrdersImpl: APIGatewayProxyHandlerV2 = async (event) => {
  try {
    const orders = await getCustomerOrders(getAuthenticatedUsername(event));
    return { statusCode: 200, body: JSON.stringify(orders) };
  } catch (error) {
    console.error("Could not load customer orders:", error);
    return respondError(error, "Could not load customer orders");
  }
};

const getStaffOrdersImpl: APIGatewayProxyHandlerV2 = async () => {
  try {
    const orders = await getStaffOrders();
    return { statusCode: 200, body: JSON.stringify(orders) };
  } catch (error) {
    console.error("Could not load staff orders:", error);
    return respondError(error, "Could not load staff orders");
  }
};

const updateOrderStatusImpl: APIGatewayProxyHandlerV2 = async (event) => {
  const orderId = event.pathParameters?.orderId;
  if (!orderId) {
    return { statusCode: 400, body: JSON.stringify({ message: "Order ID is required" }) };
  }
  if (!event.body) {
    return { statusCode: 400, body: JSON.stringify({ message: "Request body is required" }) };
  }
  let body: unknown;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ message: "Invalid JSON in request body" }) };
  }
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return { statusCode: 400, body: JSON.stringify({ message: "Invalid order status" }) };
  }
  try {
    const order = await updateOrderStatus(orderId, parsed.data.status);
    return { statusCode: 200, body: JSON.stringify(order) };
  } catch (error) {
    console.error("Could not update order status:", error);
    return respondError(error, "Could not update order status");
  }
};

const createOrderTrackingTokenImpl: APIGatewayProxyHandlerV2 = async (event) => {
  try {
    const username = getAuthenticatedUsername(event);
    return {
      statusCode: 200,
      body: JSON.stringify({ token: signOrderTrackingToken(username) }),
    };
  } catch (error) {
    console.error("Could not create order tracking token:", error);
    return respondError(error, "Could not create order tracking token");
  }
};

export const createOrderHandler = middy(createOrderImpl)
  .use(authenticateUser())
  .use(requireRole("customer"))
  .use(httpErrorHandler());

export const getCustomerOrdersHandler = middy(getCustomerOrdersImpl)
  .use(authenticateUser())
  .use(requireRole("customer"))
  .use(httpErrorHandler());

export const getStaffOrdersHandler = middy(getStaffOrdersImpl)
  .use(authenticateUser())
  .use(requireRole("staff"))
  .use(httpErrorHandler());

export const updateOrderStatusHandler = middy(updateOrderStatusImpl)
  .use(authenticateUser())
  .use(requireRole("staff"))
  .use(httpErrorHandler());

export const createOrderTrackingTokenHandler = middy(createOrderTrackingTokenImpl)
  .use(authenticateUser())
  .use(requireRole("customer"))
  .use(httpErrorHandler());
