export type OrderStatus = "pending" | "received" | "on the way" | "delivered";

export type OrderLine = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

export type OrderRecord = {
  orderId: string;
  customerUsername: string;
  items: OrderLine[];
  totalPrice: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

export type OrderUpdateMessage = {
  type: "order.status";
  order: OrderRecord;
};
