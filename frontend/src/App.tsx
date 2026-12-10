import { useCallback, useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router";
import AdminPage from "./pages/AdminPage/AdminPage";
import CustomerPage from "./pages/CustomerPage/CustomerPage";
import LandingPage from "./pages/LandingPage/LandingPage";
import LoginPanel from "./pages/LoginPanel/LoginPanel";
import MenuPage from "./pages/MenuPage/MenuPage";
import StaffPage from "./pages/StaffPage/StaffPage";
import CartPage from "./pages/CartPage/CartPage";
import PaymentPage from "./pages/PaymentPage/PaymentPage";
import ReceiptPage, { type Receipt } from "./pages/ReceiptPage/ReceiptPage";
import { useMenuStore } from "./stores/menuStore";
import { useCartStore } from "./stores/cartStore";
import type { AccountRole, AuthSession } from "./api/auth";
import { createOrder } from "./api/orders.api";
import Chatbot from "./components/chatbot/Chatbot";

type AppPage =
  | "landing"
  | "menu"
  | "cart"
  | "payment"
  | "receipt"
  | "login"
  | "register"
  | "admin"
  | "staff"
  | "customer";

const SESSION_STORAGE_KEY = "cantina-auth-session";

const pagePaths: Record<AppPage, string> = {
  landing: "/",
  menu: "/menu",
  cart: "/cart",
  payment: "/payment",
  receipt: "/receipt",
  login: "/login",
  register: "/register",
  admin: "/admin",
  staff: "/staff",
  customer: "/customer",
};

const rolePaths: Record<AccountRole, string> = {
  admin: pagePaths.admin,
  staff: pagePaths.staff,
  customer: pagePaths.customer,
};

function getStoredSession(): AuthSession | null {
  const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!stored) return null;

  try {
    const parsed: unknown = JSON.parse(stored);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("username" in parsed) ||
      typeof parsed.username !== "string" ||
      !("token" in parsed) ||
      typeof parsed.token !== "string" ||
      !("role" in parsed) ||
      !["admin", "staff", "customer"].includes(String(parsed.role))
    ) {
      throw new Error("Stored session is invalid");
    }

    const encodedPayload = parsed.token.split(".")[1];
    if (!encodedPayload) throw new Error("Stored session token is invalid");

    const base64Payload = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const paddedPayload = base64Payload.padEnd(
      Math.ceil(base64Payload.length / 4) * 4,
      "=",
    );
    const payload = JSON.parse(atob(paddedPayload)) as { exp?: unknown };
    if (typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) {
      throw new Error("Stored session has expired");
    }

    return {
      username: parsed.username,
      token: parsed.token,
      role: parsed.role as AccountRole,
      ...("email" in parsed && typeof parsed.email === "string"
        ? { email: parsed.email }
        : {}),
    };
  } catch {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

function AppRoutes() {
  const navigate = useNavigate();
  const location = useLocation();
  // True when a guest left the cart to log in, so we can send them back
  const [returnToCart, setReturnToCart] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(getStoredSession);
  const [registrationNotice, setRegistrationNotice] = useState("");
  const fetchMenu = useMenuStore((state) => state.fetchMenu);
  const clearCart = useCartStore((state) => state.clear);
  const cartItems = useCartStore((state) => state.items);
  const menuItems = useMenuStore((state) => state.menuItems);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  const pathAfterLogin = (role: AccountRole) =>
    returnToCart && role === "customer" ? pagePaths.cart : rolePaths[role];

  function handleNavigate(page: AppPage) {
    if (page === "login" || page === "register") {
      const onAuthPage =
        location.pathname === pagePaths.login ||
        location.pathname === pagePaths.register;
      if (!onAuthPage) setReturnToCart(location.pathname === pagePaths.cart);
    } else {
      setReturnToCart(false);
    }
    if (page === "login" && session) {
      navigate(rolePaths[session.role]);
      return;
    }
    navigate(pagePaths[page]);
  }

  function handleAuthenticated(authenticatedSession: AuthSession) {
    sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(authenticatedSession),
    );
    setSession(authenticatedSession);
    setRegistrationNotice("");
    navigate(pathAfterLogin(authenticatedSession.role));
  }

  function handleRegistered(username: string) {
    setRegistrationNotice(`Account created for ${username}. You can now log in.`);
    navigate(pagePaths.login);
  }

  function handleLogout() {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setSession(null);
    navigate(pagePaths.landing);
  }

  const handleAccountEmailChanged = useCallback((email: string) => {
    if (!session) return;
    const updatedSession = { ...session, email };
    sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(updatedSession),
    );
    setSession(updatedSession);
  }, [session]);

  async function handlePaymentComplete(paymentId: string) {
    const lines = menuItems.flatMap((item) => {
      const quantity = cartItems[item.id];
      return quantity
        ? [{ id: item.id, name: item.name, price: item.price, quantity }]
        : [];
    });
    let receipt: Receipt = {
      paymentId,
      createdAt: new Date().toISOString(),
      lines,
      total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
      saveFailed: false,
    };
    const orderItems = Object.entries(cartItems).map(([id, quantity]) => ({
      id,
      quantity,
    }));

    if (session?.role === "customer" && orderItems.length > 0) {
      try {
        // The saved order from DynamoDB. Prices are stored in öre.
        const order = await createOrder(session.token, orderItems);
        receipt = {
          ...receipt,
          orderId: order.orderId,
          createdAt: order.createdAt,
          lines: order.items.map((line) => ({ ...line, price: line.price / 100 })),
          total: order.totalPrice / 100,
        };
      } catch (error) {
        console.error("Could not save the order:", error);
        receipt.saveFailed = true;
      }
    }

    clearCart();
    navigate(pagePaths.receipt, { state: receipt });
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<LandingPage onNavigate={handleNavigate} />}
      />
      <Route
        path="/menu"
        element={<MenuPage onNavigate={handleNavigate} />}
      />
      <Route
        path="/cart"
        element={
          <CartPage
            onNavigate={handleNavigate}
            role={session?.role}
          />
        }
      />
      <Route
        path="/payment"
        element={
          // Only customers can pay, so that every paid order is saved
          session?.role === "customer" ? (
            <PaymentPage
              onBack={() => navigate(pagePaths.cart)}
              onPaid={handlePaymentComplete}
            />
          ) : (
            <Navigate to={pagePaths.cart} replace />
          )
        }
      />
      <Route
        path="/receipt"
        element={
          <ReceiptPage
            doneLabel={session?.role === "customer" ? "See my orders" : "Back to start"}
            onDone={() =>
              navigate(session?.role === "customer" ? pagePaths.customer : pagePaths.landing)
            }
          />
        }
      />
      <Route
        path="/login"
        element={
          session ? (
            <Navigate to={pathAfterLogin(session.role)} replace />
          ) : (
            <LoginPanel
              mode="login"
              onNavigate={handleNavigate}
              onAuthenticated={handleAuthenticated}
              onRegistered={handleRegistered}
              registrationNotice={registrationNotice}
            />
          )
        }
      />
      <Route
        path="/register"
        element={
          session ? (
            <Navigate to={pathAfterLogin(session.role)} replace />
          ) : (
            <LoginPanel
              mode="register"
              onNavigate={handleNavigate}
              onAuthenticated={handleAuthenticated}
              onRegistered={handleRegistered}
              registrationNotice={registrationNotice}
            />
          )
        }
      />
      <Route
        path="/admin"
        element={
          session?.role === "admin" ? (
            <AdminPage
              username={session.username}
              token={session.token}
              onNavigate={handleNavigate}
              onLogout={handleLogout}
            />
          ) : (
            <Navigate to={pagePaths.landing} replace />
          )
        }
      />
      <Route
        path="/staff"
        element={
          session?.role === "staff" ? (
            <StaffPage
              username={session.username}
              token={session.token}
              email={session.email}
              onEmailChanged={handleAccountEmailChanged}
              onNavigate={handleNavigate}
              onLogout={handleLogout}
            />
          ) : (
            <Navigate to={pagePaths.landing} replace />
          )
        }
      />
      <Route
        path="/customer"
        element={
          session?.role === "customer" ? (
            <CustomerPage
              username={session.username}
              token={session.token}
              email={session.email}
              onEmailChanged={handleAccountEmailChanged}
              onNavigate={handleNavigate}
              onLogout={handleLogout}
            />
          ) : (
            <Navigate to={pagePaths.landing} replace />
          )
        }
      />
      <Route path="*" element={<Navigate to={pagePaths.landing} replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
      <Chatbot />
    </BrowserRouter>
  );
}

export default App;
