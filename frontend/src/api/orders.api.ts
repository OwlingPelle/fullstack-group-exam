import { authorizationHeaders } from "./auth";
import type {
  OrderRecord,
  OrderStatus,
  OrderUpdateMessage,
} from "../types/order.types";

const getApiUrl = (): string => {
  const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
  if (!apiUrl) {
    throw new Error("Set VITE_API_URL in frontend/.env.local.");
  }
  return apiUrl;
};

const request = async (
  path: string,
  token: string,
  method = "GET",
  payload?: unknown,
): Promise<unknown> => {
  const response = await fetch(`${getApiUrl()}${path}`, {
    method,
    headers: {
      ...authorizationHeaders(token),
      ...(payload ? { "Content-Type": "application/json" } : {}),
    },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });
  const raw = await response.text();
  let data: unknown;
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { message: raw };
  }
  if (!response.ok) {
    const message =
      isRecord(data) && typeof data.message === "string"
        ? data.message
        : "The order request failed.";
    throw new Error(message);
  }
  return data;
};

export async function createOrder(
  token: string,
  items: Array<{ id: string; quantity: number }>,
): Promise<OrderRecord> {
  return parseOrder(await request("/orders", token, "POST", { items }));
}

export async function getCustomerOrders(token: string): Promise<OrderRecord[]> {
  return parseOrders(await request("/orders", token));
}

export async function getStaffOrders(token: string): Promise<OrderRecord[]> {
  return parseOrders(await request("/staff/orders", token));
}

export async function setOrderStatus(
  token: string,
  orderId: string,
  status: OrderStatus,
): Promise<OrderRecord> {
  return parseOrder(
    await request(
      `/staff/orders/${encodeURIComponent(orderId)}`,
      token,
      "PATCH",
      { status },
    ),
  );
}

export async function getOrderTrackingToken(token: string): Promise<string> {
  const data = await request("/order-tracking-token", token, "POST", {});
  if (!isRecord(data) || typeof data.token !== "string") {
    throw new Error("The tracking token response is invalid.");
  }
  return data.token;
}

export function getOrderTrackingSocketUrl(token: string): string {
  const socketUrl = import.meta.env.VITE_WS_URL?.replace(/\/+$/, "");
  if (!socketUrl) {
    throw new Error("Set VITE_WS_URL to enable live order updates.");
  }
  const url = new URL(`${socketUrl}/tracking`);
  url.searchParams.set("token", token);
  return url.toString();
}

export function parseOrderUpdateMessage(value: unknown): OrderUpdateMessage | null {
  if (!isRecord(value) || value.type !== "order.status") return null;
  try {
    return { type: "order.status", order: parseOrder(value.order) };
  } catch {
    return null;
  }
}

function parseOrders(value: unknown): OrderRecord[] {
  if (!Array.isArray(value)) {
    throw new Error("The orders response is invalid.");
  }
  return value.map(parseOrder);
}

function parseOrder(value: unknown): OrderRecord {
  if (
    !isRecord(value) ||
    typeof value.orderId !== "string" ||
    typeof value.customerUsername !== "string" ||
    !Array.isArray(value.items) ||
    typeof value.totalPrice !== "number" ||
    !isOrderStatus(value.status) ||
    typeof value.createdAt !== "string" ||
    typeof value.updatedAt !== "string"
  ) {
    throw new Error("The order response is invalid.");
  }
  const items = value.items.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.name !== "string" ||
      typeof item.price !== "number" ||
      typeof item.quantity !== "number"
    ) {
      throw new Error("The order item response is invalid.");
    }
    return {
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    };
  });
  return {
    orderId: value.orderId,
    customerUsername: value.customerUsername,
    items,
    totalPrice: value.totalPrice,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    value === "pending" ||
    value === "received" ||
    value === "on the way" ||
    value === "delivered"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
