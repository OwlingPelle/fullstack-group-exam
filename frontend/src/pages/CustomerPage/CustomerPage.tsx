import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import BottomNav from "../../components/BottomNav";
import AccountSettingsModal from "../../components/AccountSettingsModal";
import {
  getCustomerOrders,
  getOrderTrackingSocketUrl,
  getOrderTrackingToken,
  parseOrderUpdateMessage,
} from "../../api/orders.api";
import type { OrderRecord, OrderStatus } from "../../types/order.types";
import "../AdminPage/AdminPage.css";
import "./CustomerPage.css";
import type { Receipt } from "../ReceiptPage/ReceiptPage";

type CustomerPageProps = {
  username: string;
  token: string;
  email?: string;
  onEmailChanged: (email: string) => void;
  onNavigate: (page: "landing" | "menu" | "cart" | "login" | "admin" | "staff" | "customer") => void;
  onLogout: () => void;
};

const orderSteps: OrderStatus[] = ["pending", "received", "on the way", "delivered"];

const orderStepLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  received: "Received",
  "on the way": "On the way",
  delivered: "Delivered",
};

const statusClassNames: Record<OrderStatus, string> = {
  pending: "pending",
  received: "received",
  "on the way": "on-the-way",
  delivered: "delivered",
};

function CustomerPage({
  username,
  token,
  email,
  onEmailChanged,
  onNavigate,
  onLogout,
}: CustomerPageProps) {
  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLive, setIsLive] = useState(false);
  const displayName = username.trim();
  const firstName = displayName.split(/\s+/)[0];

  useEffect(() => {
    let active = true;
    let socket: WebSocket | undefined;
    let reconnectTimer: number | undefined;

    const refreshOrders = async () => {
      try {
        const latestOrders = await getCustomerOrders(token);
        if (active) {
          setOrders(latestOrders);
          setErrorMessage("");
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Could not load your orders.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    const connect = async () => {
      try {
        const trackingToken = await getOrderTrackingToken(token);
        if (!active) return;
        socket = new WebSocket(getOrderTrackingSocketUrl(trackingToken));
        socket.onopen = () => {
          if (!active) return;
          setIsLive(true);
          void refreshOrders();
        };
        socket.onmessage = (event) => {
          let message: unknown;
          try {
            message = JSON.parse(String(event.data));
          } catch {
            return;
          }
          const update = parseOrderUpdateMessage(message);
          if (!update || !active) return;
          setOrders((current) => {
            const found = current.some((order) => order.orderId === update.order.orderId);
            const next = found
              ? current.map((order) =>
                  order.orderId === update.order.orderId ? update.order : order,
                )
              : [...current, update.order];
            return next.sort((left, right) =>
              right.createdAt.localeCompare(left.createdAt),
            );
          });
        };
        socket.onclose = () => {
          if (!active) return;
          setIsLive(false);
          reconnectTimer = window.setTimeout(() => void connect(), 3000);
        };
        socket.onerror = () => {
          if (active) setIsLive(false);
        };
      } catch {
        if (!active) return;
        setIsLive(false);
        reconnectTimer = window.setTimeout(() => void connect(), 5000);
      }
    };

    void refreshOrders();
    void connect();
    return () => {
      active = false;
      if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [token]);

  return (
    <main className="admin-page customer-page page-frame">
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">STARS CANTINA / CUSTOMER</p>
          <h1 className="admin-brand">My orders</h1>
        </div>
        <div className="admin-header__user">
          <span className="admin-avatar" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</span>
          <span className="admin-header__name">{displayName}</span>
          <button
            className="admin-button admin-button--quiet"
            onClick={() => setShowAccountSettings(true)}
            type="button"
          >
            Account settings
          </button>
          <button
            className="admin-button admin-button--quiet admin-header__logout"
            onClick={onLogout}
            type="button"
          >
            Log out
          </button>
        </div>
      </header>
      <div className="admin-colour-stripes" aria-hidden="true" />

      <section className="admin-content customer-content" aria-labelledby="customer-page-title">
        <div className="admin-content__heading">
          <div>
            <p className="admin-eyebrow">YOUR ACCOUNT</p>
            <h2 id="customer-page-title">Order history</h2>
          </div>
          <span className={`customer-live-indicator${isLive ? " customer-live-indicator--connected" : ""}`}>
            <span aria-hidden="true" />
            {isLive ? "Live updates" : "Reconnecting"}
          </span>
        </div>

        <p className="customer-intro">
          Welcome back, {firstName}. Track each order as it moves through the kitchen and delivery.
        </p>

        {errorMessage && <p className="admin-notice" role="alert">{errorMessage}</p>}

        <div className="customer-order-list" aria-label={`Orders for ${displayName}`}>
          {isLoading ? (
            <p className="admin-empty">Loading your orders…</p>
          ) : orders.length === 0 ? (
            <p className="admin-empty">No orders yet. Your order history will appear here.</p>
          ) : (
            orders.map((order) => (
              <CustomerOrderCard key={order.orderId} order={order} />
            ))
          )}
        </div>
      </section>

      <BottomNav currentPage="customer" onNavigate={onNavigate} />
      {showAccountSettings && (
        <AccountSettingsModal
          token={token}
          initialEmail={email}
          onClose={() => setShowAccountSettings(false)}
          onEmailChanged={onEmailChanged}
          allowDelete
          onAccountDeleted={onLogout}
        />
      )}
    </main>
  );
}

function CustomerOrderCard({ order }: { order: OrderRecord }) {
  const activeStep = orderSteps.indexOf(order.status);
  const progress = (activeStep / (orderSteps.length - 1)) * 100;
  const navigate = useNavigate();

  const showReceipt = () => {
    // Prices are stored in öre, the receipt shows kronor
    const receipt: Receipt = {
      orderId: order.orderId,
      createdAt: order.createdAt,
      lines: order.items.map((item) => ({ ...item, price: item.price / 100 })),
      total: order.totalPrice / 100,
      saveFailed: false,
    };
    navigate("/receipt", { state: receipt });
  };

  return (
    <article className="customer-order-card">
      <div className="customer-order-card__header">
        <div>
          <p className="admin-eyebrow">ORDER #{order.orderId.slice(0, 8)}</p>
          <h3>{orderStepLabels[order.status]}</h3>
        </div>
        <span className={`customer-status customer-status--${statusClassNames[order.status]}`}>
          {orderStepLabels[order.status]}
        </span>
      </div>
      <p className="customer-order-date">
        Placed {new Date(order.createdAt).toLocaleString()}
      </p>
      <div className="customer-progress" role="list" aria-label={`Order status: ${orderStepLabels[order.status]}`}>
        <span className="customer-progress__track" aria-hidden="true">
          <span className="customer-progress__fill" style={{ width: `${progress}%` }} />
          <span className="customer-progress__traveler" style={{ left: `${progress}%` }} />
        </span>
        {orderSteps.map((status, index) => (
          <div
            className={[
              "customer-progress__step",
              index <= activeStep ? "customer-progress__step--complete" : "",
              index === activeStep ? "customer-progress__step--current" : "",
            ].filter(Boolean).join(" ")}
            key={status}
            role="listitem"
            aria-current={index === activeStep ? "step" : undefined}
          >
            <span className="customer-progress__marker" aria-hidden="true" />
            <span>{orderStepLabels[status]}</span>
          </div>
        ))}
      </div>
      <ul className="customer-order-items">
        {order.items.map((item) => (
          <li key={item.id}>
            <span>{item.name} × {item.quantity}</span>
            <strong>{((item.price * item.quantity) / 100).toFixed(2)} kr</strong>
          </li>
        ))}
      </ul>
      <p className="customer-order-total">
        <span>Total</span>
        <strong>{(order.totalPrice / 100).toFixed(2)} kr</strong>
      </p>
      <button
        className="admin-button admin-button--quiet"
        onClick={showReceipt}
        type="button"
      >
        Show receipt
      </button>
    </article>
  );
}

export default CustomerPage;
