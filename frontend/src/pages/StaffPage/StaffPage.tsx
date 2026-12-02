import { useCallback, useEffect, useState } from "react";
import BottomNav from "../../components/BottomNav";
import AccountSettingsModal from "../../components/AccountSettingsModal";
import { getStaffOrders, setOrderStatus } from "../../api/orders.api";
import type { OrderRecord, OrderStatus } from "../../types/order.types";
import "../AdminPage/AdminPage.css";
import "./StaffPage.css";

type StaffPageProps = {
  username: string;
  token: string;
  email?: string;
  onEmailChanged: (email: string) => void;
  onNavigate: (page: "landing" | "menu" | "cart" | "login" | "admin" | "staff" | "customer") => void;
  onLogout: () => void;
};

const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "received",
  received: "on the way",
  "on the way": "delivered",
};

const statusClassNames: Record<OrderStatus, string> = {
  pending: "pending",
  received: "received",
  "on the way": "on-the-way",
  delivered: "delivered",
};

function StaffPage({
  username,
  token,
  email,
  onEmailChanged,
  onNavigate,
  onLogout,
}: StaffPageProps) {
  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const staffName = username.trim();

  const refreshOrders = useCallback(async () => {
    try {
      const latestOrders = await getStaffOrders(token);
      setOrders(latestOrders);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load customer orders.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => void refreshOrders(), 0);
    const refreshTimer = window.setInterval(() => void refreshOrders(), 15000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(refreshTimer);
    };
  }, [refreshOrders]);

  const advanceOrder = async (order: OrderRecord) => {
    const status = nextStatus[order.status];
    if (!status) return;
    setUpdatingOrderId(order.orderId);
    setErrorMessage("");
    try {
      const updatedOrder = await setOrderStatus(token, order.orderId, status);
      setOrders((current) =>
        current.map((item) =>
          item.orderId === updatedOrder.orderId ? updatedOrder : item,
        ),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not update order status.",
      );
      void refreshOrders();
    } finally {
      setUpdatingOrderId("");
    }
  };

  return (
    <main className="admin-page staff-page page-frame">
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">STARS CANTINA / STAFF</p>
          <h1 className="admin-brand">Order desk</h1>
        </div>
        <div className="admin-header__user">
          <span className="admin-avatar" aria-hidden="true">{staffName.charAt(0).toUpperCase()}</span>
          <span className="admin-header__name">{staffName}</span>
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

      <section className="admin-content staff-content" aria-labelledby="staff-page-title">
        <div className="admin-content__heading">
          <div>
            <p className="admin-eyebrow">SERVICE DESK</p>
            <h2 id="staff-page-title">Customer orders</h2>
          </div>
          <button
            className="admin-button admin-button--quiet"
            onClick={() => void refreshOrders()}
            type="button"
          >
            Refresh
          </button>
        </div>

        <p className="staff-intro">
          Orders are loaded from the database. New orders appear automatically while this page is open.
        </p>
        {errorMessage && <p className="admin-notice" role="alert">{errorMessage}</p>}

        <div className="staff-order-list" aria-label="Customer orders">
          {isLoading ? (
            <p className="admin-empty">Loading customer orders…</p>
          ) : orders.length === 0 ? (
            <p className="admin-empty">There are no customer orders yet.</p>
          ) : (
            orders.map((order) => {
              const next = nextStatus[order.status];
              return (
                <article className="staff-order-card" key={order.orderId}>
                  <div className="staff-order-card__header">
                    <div>
                      <p className="admin-eyebrow">ORDER #{order.orderId.slice(0, 8)}</p>
                      <h3>{order.customerUsername}</h3>
                    </div>
                    <span className={`staff-status staff-status--${statusClassNames[order.status]}`}>
                      {order.status}
                    </span>
                  </div>
                  <div className="staff-order-customer">
                    <div>
                      <span>Placed</span>
                      <strong>{new Date(order.createdAt).toLocaleString()}</strong>
                    </div>
                    <div>
                      <span>Order ID</span>
                      <strong>{order.orderId}</strong>
                    </div>
                  </div>
                  <ul className="staff-order-items">
                    {order.items.map((item) => (
                      <li key={item.id}>
                        <span>{item.name} × {item.quantity}</span>
                        <strong>{((item.price * item.quantity) / 100).toFixed(2)} kr</strong>
                      </li>
                    ))}
                  </ul>
                  <p className="staff-order-total">
                    <span>Total</span>
                    <strong>{(order.totalPrice / 100).toFixed(2)} kr</strong>
                  </p>
                  <div className="staff-order-action">
                    <p>
                      {next ? `Move this order to “${next}”.` : "This order is complete."}
                    </p>
                    {next && (
                      <button
                        className="admin-button admin-button--primary"
                        type="button"
                        disabled={updatingOrderId === order.orderId}
                        onClick={() => void advanceOrder(order)}
                      >
                        {updatingOrderId === order.orderId
                          ? "Updating…"
                          : `Mark ${next}`}
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      <BottomNav currentPage="staff" onNavigate={onNavigate} />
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

export default StaffPage;
