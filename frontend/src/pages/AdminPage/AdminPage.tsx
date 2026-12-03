
import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminModal from "../../components/AdminModal";
import BottomNav from "../../components/BottomNav";
import AccountSettingsModal from "../../components/AccountSettingsModal";
import type {
  AccountRecord,
  CustomerAccount,
  StaffAccount,
} from "../../types/account.types";
import {
  menuCategories,
  type MenuCategory,
  type MenuItem,
} from "../../types/menu.types";
import {
  getMenuItems,
  saveMenuItem as saveMenuItemApi,
  deleteMenuItem as deleteMenuItemApi,
} from "../../api/menu.api";
import {
  deleteStaffAccount,
  getCustomerAccounts,
  getStaffAccounts,
  updateManagedAccount,
} from "../../api/accounts.api";
import { getOwnAccount, type OwnAccount } from "../../api/auth";
import { useMenuStore } from "../../stores/menuStore";
import "./AdminPage.css";

type AdminSection = "overview" | "menu" | "personnel" | "accounts" | "profile";

type DialogState =
  | { kind: "menu"; item?: MenuItem }
  | { kind: "account"; account: AccountRecord }
  | null;

type AdminPageProps = {
  username: string;
  token: string;
  onNavigate: (page: "landing" | "menu" | "cart" | "login" | "admin" | "staff" | "customer") => void;
  onLogout: () => void;
};

const sections: { id: AdminSection; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "menu", label: "Food menu" },
  { id: "personnel", label: "Personnel" },
  { id: "accounts", label: "Accounts" },
  { id: "profile", label: "My account" },
];

function AdminPage({ username, token, onNavigate, onLogout }: AdminPageProps) {
  const fetchMenu = useMenuStore((state) => state.fetchMenu);
  const [section, setSection] = useState<AdminSection>("overview");
  const [items, setItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState("");
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>([]);
  const [staffAccountsLoading, setStaffAccountsLoading] = useState(true);
  const [staffAccountsError, setStaffAccountsError] = useState("");
  const [customerAccounts, setCustomerAccounts] = useState<CustomerAccount[]>([]);
  const [customerAccountsLoading, setCustomerAccountsLoading] = useState(true);
  const [customerAccountsError, setCustomerAccountsError] = useState("");
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountError, setAccountError] = useState("");
  const [ownAccount, setOwnAccount] = useState<OwnAccount | null>(null);
  const handleAccountEmailChanged = useCallback((email: string) => {
    setOwnAccount((current) => current ? { ...current, email } : current);
  }, []);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState("");
  const [showAccountSettings, setShowAccountSettings] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadMenu() {
      try {
        const menuItems = await getMenuItems(token);

        if (!cancelled) {
          setItems(menuItems);
          setMenuError("");
        }
      } catch (error) {
        console.error("Could not load menu:", error);

        if (!cancelled) {
          setMenuError("Could not load the menu from the server. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setMenuLoading(false);
        }
      }
    }

    loadMenu();

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    let cancelled = false;

    async function loadStaffAccounts() {
      try {
        const users = await getStaffAccounts(token);
        if (!cancelled) {
          setStaffAccounts(users);
          setStaffAccountsError("");
        }
      } catch (error) {
        console.error("Could not load staff accounts:", error);
        if (!cancelled) {
          setStaffAccountsError("Could not load staff accounts from the backend.");
        }
      } finally {
        if (!cancelled) {
          setStaffAccountsLoading(false);
        }
      }
    }

    loadStaffAccounts();

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    let cancelled = false;

    async function loadCustomerAccounts() {
      try {
        const users = await getCustomerAccounts(token);
        if (!cancelled) {
          setCustomerAccounts(users);
          setCustomerAccountsError("");
        }
      } catch (error) {
        console.error("Could not load customer accounts:", error);
        if (!cancelled) {
          setCustomerAccountsError("Could not load customer accounts from the backend.");
        }
      } finally {
        if (!cancelled) {
          setCustomerAccountsLoading(false);
        }
      }
    }

    loadCustomerAccounts();

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        const account = await getOwnAccount(token);

        if (!cancelled) {
          setOwnAccount(account);
          setAccountError("");
        }
      } catch (error) {
        console.error("Could not load admin account:", error);
        if (!cancelled) {
          setAccountError("Could not load your account from the backend.");
        }
      } finally {
        if (!cancelled) {
          setAccountLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const accounts: AccountRecord[] = [
    ...(ownAccount
      ? [{
          id: ownAccount.username,
          name: ownAccount.username,
          email: ownAccount.email,
          role: "Admin" as const,
          status: "Active" as const,
        }]
      : []),
    ...staffAccounts.map((account) => ({
      id: account.username,
      name: account.username,
      email: account.email,
      role: "Staff" as const,
      status: "Active" as const,
    })),
    ...customerAccounts.map((account) => ({
      id: account.username,
      name: account.username,
      email: account.email,
      role: "Customer" as const,
      status: "Active" as const,
    })),
  ];
  const adminDisplayName = ownAccount?.username ?? username;
  const accountsLoading =
    accountLoading || staffAccountsLoading || customerAccountsLoading;

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3200);
  }

  async function saveMenuItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "menu") return;

    const form = new FormData(event.currentTarget);

    const saved: MenuItem = {
      id: dialog.item?.id ?? `menu-${crypto.randomUUID()}`,
      name: String(form.get("name")).trim(),
      description: String(form.get("description")).trim(),
      price: Number(form.get("price")),
      category: String(form.get("category")) as MenuCategory,
      color: String(form.get("color")),
      image: dialog.item?.image,
    };

    try {
      await saveMenuItemApi(saved, token);
      await fetchMenu();

      setItems((current) =>
        dialog.item
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved],
      );

      setDialog(null);
      showNotice(dialog.item ? "Menu item updated." : "Menu item added.");
    } catch (error) {
      console.error("Could not save menu item:", error);
      showNotice("Could not save menu item. Please try again.");
    }
  }

  async function saveManagedAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog?.kind !== "account") return;

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim().toLowerCase();
    const newPassword = String(form.get("newPassword"));
    const confirmPassword = String(form.get("confirmPassword"));

    if (
      (newPassword || confirmPassword) &&
      newPassword !== confirmPassword
    ) {
      showNotice("The new passwords do not match.");
      return;
    }
    if (
      newPassword &&
      (newPassword.length < 8 || new TextEncoder().encode(newPassword).length > 72)
    ) {
      showNotice("New password must be between 8 and 72 bytes.");
      return;
    }
    if (email === dialog.account.email.trim().toLowerCase() && !newPassword) {
      showNotice("There are no account changes to save.");
      return;
    }

    try {
      await updateManagedAccount(
        dialog.account.id,
        email,
        newPassword || undefined,
        token,
      );
      if (dialog.account.role === "Staff") {
        setStaffAccounts((current) =>
          current.map((account) =>
            account.username === dialog.account.id ? { ...account, email } : account,
          ),
        );
      } else if (dialog.account.role === "Customer") {
        setCustomerAccounts((current) =>
          current.map((account) =>
            account.username === dialog.account.id ? { ...account, email } : account,
          ),
        );
      }

      setDialog(null);
      showNotice(`${dialog.account.role} account updated.`);
    } catch (error) {
      console.error("Could not update account:", error);
      showNotice(
        error instanceof Error ? error.message : "Could not update account.",
      );
    }
  }

  async function removeStaffAccount(account: StaffAccount) {
    if (!window.confirm(`Remove staff account "${account.username}"? This cannot be undone.`)) return;

    try {
      await deleteStaffAccount(account.username, token);
      setStaffAccounts((current) =>
        current.filter((entry) => entry.username !== account.username),
      );
      showNotice("Staff account removed.");
    } catch (error) {
      console.error("Could not remove staff account:", error);
      showNotice("Could not remove staff account. Please try again.");
    }
  }

  async function removeMenuItem(item: MenuItem) {
    if (!window.confirm(`Remove "${item.name}" from the menu?`)) return;

    try {
      await deleteMenuItemApi(item.id, token);
      await fetchMenu();

      setItems((current) => current.filter((entry) => entry.id !== item.id));
      showNotice("Menu item removed.");
    } catch (error) {
      console.error("Could not delete menu item:", error);
      showNotice("Could not delete menu item. Please try again.");
    }
  }

  const heading = sections.find((item) => item.id === section)?.label ?? "Overview";

  return (
    <main className="admin-page page-frame">
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">STARS CANTINA / ADMIN</p>
          <h1 className="admin-brand">Control room</h1>
        </div>

        <div className="admin-header__user">
          <span className="admin-avatar" aria-hidden="true">{adminDisplayName.charAt(0).toUpperCase()}</span>
          <span className="admin-header__name">{adminDisplayName}</span>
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

      <div className="admin-layout">
        <aside className="admin-sidebar" aria-label="Administration sections">
          <p className="admin-sidebar__label">Manage</p>

          {sections.map((item) => (
            <button
              aria-current={section === item.id ? "page" : undefined}
              className="admin-sidebar__link"
              key={item.id}
              onClick={() => setSection(item.id)}
              type="button"
            >
              <span aria-hidden="true">
                {item.id === "overview"
                  ? "⌂"
                  : item.id === "menu"
                    ? "✦"
                    : item.id === "personnel"
                      ? "◉"
                      : item.id === "accounts"
                        ? "◎"
                        : "○"}
              </span>
              {item.label}
            </button>
          ))}

          <div className="admin-sidebar__note">
            <small>Admin records are loaded from the configured backend.</small>
          </div>
        </aside>

        <section className="admin-content" aria-labelledby="admin-section-title">
          <div className="admin-content__heading">
            <div>
              <p className="admin-eyebrow">ADMINISTRATION</p>
              <h2 id="admin-section-title">{heading}</h2>
            </div>

            {section === "menu" && (
              <button
                className="admin-button admin-button--primary"
                onClick={() => setDialog({ kind: "menu" })}
                type="button"
              >
                + Add menu item
              </button>
            )}

          </div>

          {notice && <p className="admin-notice" role="status">{notice}</p>}

          {section === "overview" && (
            <div className="admin-overview">
              <p className="admin-welcome">
                Welcome back, {adminDisplayName.split(" ")[0]}. Here’s what’s happening at the cantina.
              </p>

              <div className="admin-stat-grid">
                <article className="admin-stat-card">
                  <span>Menu items</span>
                  <strong>{menuLoading ? "…" : items.length}</strong>
                  <small>Across all categories</small>
                </article>

                <article className="admin-stat-card">
                  <span>Staff accounts</span>
                  <strong>{staffAccountsLoading ? "…" : staffAccounts.length}</strong>
                  <small>Accounts with the staff role</small>
                </article>

                <article className="admin-stat-card">
                  <span>Customer accounts</span>
                  <strong>{customerAccountsLoading ? "…" : customerAccounts.length}</strong>
                  <small>Accounts with the customer role</small>
                </article>
              </div>

              <div className="admin-overview-card">
                <div>
                  <p className="admin-eyebrow">QUICK ACTION</p>
                  <h3>Keep your cantina up to date</h3>
                  <p>Manage menu offerings, team details and account access from one place.</p>
                </div>

                <button
                  className="admin-button admin-button--outline"
                  onClick={() => setSection("menu")}
                  type="button"
                >
                  Manage menu
                </button>
              </div>

              <p className="admin-data-note">
                Dashboard account data is loaded from AWS. Customer and staff totals include login accounts by role.
              </p>
            </div>
          )}

          {section === "menu" && (
            <div className="admin-list">
              {menuLoading && <p className="admin-empty">Loading menu...</p>}

              {menuError && <p className="admin-form-error" role="alert">{menuError}</p>}

              {!menuLoading && !menuError && items.map((item) => (
                <article className="admin-row admin-menu-row" key={item.id}>
                  <span
                    className="admin-menu-swatch"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />

                  <div className="admin-row__main">
                    <strong>{item.name}</strong>
                    <span>{item.category} · {item.description}</span>
                  </div>

                  <strong className="admin-row__price">{item.price} kr</strong>

                  <div className="admin-row__actions">
                    <button
                      className="admin-button admin-button--quiet"
                      onClick={() => setDialog({ kind: "menu", item })}
                      type="button"
                    >
                      Edit
                    </button>

                    <button
                      className="admin-button admin-button--danger"
                      onClick={() => removeMenuItem(item)}
                      type="button"
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}

              {!menuLoading && !menuError && items.length === 0 && (
                <p className="admin-empty">No menu items yet. Add one to get started.</p>
              )}
            </div>
          )}

          {section === "personnel" && (
            <>
              <p className="admin-section-intro">
                Staff logins are listed from AWS DynamoDB. Manage roles on each USER profile in AWS; staff can update their own email and password in Account settings.
              </p>

              <div className="admin-list">
                {staffAccountsLoading && <p className="admin-empty">Loading staff accounts...</p>}
                {staffAccountsError && <p className="admin-form-error" role="alert">{staffAccountsError}</p>}
                {!staffAccountsLoading && !staffAccountsError && staffAccounts.map((staffAccount) => (
                  <article className="admin-row" key={staffAccount.username}>
                    <span className="admin-avatar admin-avatar--small" aria-hidden="true">
                      {staffAccount.username.charAt(0).toUpperCase()}
                    </span>

                    <div className="admin-row__main">
                      <strong>{staffAccount.username}</strong>
                      <span>{staffAccount.email}</span>
                    </div>

                    <div className="admin-row__actions">
                      <span className="admin-pill">Staff</span>
                      <button
                        className="admin-button admin-button--danger"
                        onClick={() => removeStaffAccount(staffAccount)}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                ))}

                {!staffAccountsLoading && !staffAccountsError && staffAccounts.length === 0 && (
                  <p className="admin-empty">No user accounts currently have the staff role.</p>
                )}
              </div>
            </>
          )}

          {section === "accounts" && (
            <>
              <p className="admin-section-intro">
                Admin, staff, and customer login accounts loaded from AWS.
              </p>

              <div className="admin-list">
                {accountsLoading && <p className="admin-empty">Loading accounts...</p>}
                {accountError && <p className="admin-form-error" role="alert">{accountError}</p>}
                {staffAccountsError && <p className="admin-form-error" role="alert">{staffAccountsError}</p>}
                {customerAccountsError && <p className="admin-form-error" role="alert">{customerAccountsError}</p>}
                {accounts.map((account) => (
                  <article className="admin-row" key={account.id}>
                    <span className="admin-avatar admin-avatar--small" aria-hidden="true">
                      {account.name.charAt(0)}
                    </span>

                    <div className="admin-row__main">
                      <strong>{account.name}</strong>
                      <span>{account.email}</span>
                    </div>

                    <div className="admin-row__actions">
                      <span className="admin-pill">{account.role}</span>
                      {account.role !== "Admin" && (
                        <button
                          className="admin-button admin-button--quiet"
                          onClick={() => setDialog({ kind: "account", account })}
                          type="button"
                        >
                          Edit
                        </button>
                      )}
                    </div>

                  </article>
                ))}
                {!accountsLoading &&
                  !accountError &&
                  !staffAccountsError &&
                  !customerAccountsError &&
                  accounts.length === 0 && (
                  <p className="admin-empty">No account records were returned by the backend.</p>
                )}
              </div>

              <p className="admin-security-note">
                Users can update their own email and password in Account settings. Admins can edit staff and customer accounts here.
              </p>
            </>
          )}

          {section === "profile" && (
            <>
              {accountLoading && <p className="admin-empty">Loading account...</p>}
              {accountError && <p className="admin-form-error" role="alert">{accountError}</p>}
              {ownAccount && (
                <div className="admin-profile-card">
                  <span className="admin-avatar admin-avatar--large" aria-hidden="true">
                    {ownAccount.username.charAt(0).toUpperCase()}
                  </span>

                  <div className="admin-profile-card__details">
                    <p className="admin-eyebrow">ADMIN ACCOUNT</p>
                    <h3>{ownAccount.username}</h3>
                    <p>{ownAccount.email}</p>
                    <span className="admin-pill admin-pill--active">Administrator</span>
                  </div>
                  <div className="admin-profile-card__actions">
                    <button
                      className="admin-button admin-button--quiet"
                      onClick={() => setShowAccountSettings(true)}
                      type="button"
                    >
                      Account settings
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <BottomNav currentPage="admin" onNavigate={onNavigate} />

      {dialog?.kind === "menu" && (
        <AdminModal
          title={dialog.item ? "Edit menu item" : "Add menu item"}
          onClose={() => setDialog(null)}
          onSubmit={saveMenuItem}
          submitLabel={dialog.item ? "Save changes" : "Add item"}
        >
          <label className="admin-field">
            Item name
            <input name="name" defaultValue={dialog.item?.name ?? ""} required maxLength={70} />
          </label>

          <label className="admin-field">
            Description
            <textarea
              name="description"
              defaultValue={dialog.item?.description ?? ""}
              required
              rows={3}
              maxLength={220}
            />
          </label>

          <div className="admin-form-grid">
            <label className="admin-field">
              Price (kr)
              <input
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                defaultValue={dialog.item?.price ?? ""}
                required
              />
            </label>

            <label className="admin-field">
              Category
              <select name="category" defaultValue={dialog.item?.category ?? "Main dishes"}>
                {menuCategories
                  .filter((category) => category !== "All")
                  .map((category) => (
                    <option key={category}>{category}</option>
                  ))}
              </select>
            </label>
          </div>

          <label className="admin-field">
            Accent colour
            <input name="color" type="color" defaultValue={dialog.item?.color ?? "#ee6b2f"} />
          </label>
        </AdminModal>
      )}

      {dialog?.kind === "account" && (
        <AdminModal
          title={`Edit ${dialog.account.role.toLowerCase()} account`}
          onClose={() => setDialog(null)}
          onSubmit={saveManagedAccount}
          submitLabel="Save changes"
        >
          <div className="admin-profile-card__details">
            <p className="admin-eyebrow">{dialog.account.name}</p>
            <span className="admin-pill">{dialog.account.role}</span>
          </div>

          <p className="admin-security-note">
            Username and role are not changed here. Roles are managed in AWS.
          </p>

          <label className="admin-field">
            Email
            <input
              name="email"
              type="email"
              defaultValue={dialog.account.email}
              required
              maxLength={120}
            />
          </label>

          <label className="admin-field">
            New password (leave blank to keep current)
            <input
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
            />
          </label>

          <label className="admin-field">
            Confirm new password
            <input
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
            />
          </label>
        </AdminModal>
      )}

      {showAccountSettings && (
        <AccountSettingsModal
          token={token}
          initialEmail={ownAccount?.email}
          onClose={() => setShowAccountSettings(false)}
          onEmailChanged={handleAccountEmailChanged}
        />
      )}
    </main>
  );
}

export default AdminPage;
