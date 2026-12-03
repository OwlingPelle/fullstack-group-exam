import { useEffect, useState, type FormEvent } from "react";
import AdminModal from "./AdminModal";
import { deleteOwnAccount, getOwnAccount, updateOwnAccount } from "../api/auth";

type AccountSettingsModalProps = {
  token: string;
  initialEmail?: string;
  onClose: () => void;
  onEmailChanged?: (email: string) => void;
  allowDelete?: boolean;
  onAccountDeleted?: () => void;
};

function AccountSettingsModal({
  token,
  initialEmail,
  onClose,
  onEmailChanged,
  allowDelete = false,
  onAccountDeleted,
}: AccountSettingsModalProps) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(initialEmail === undefined);
  const [email, setEmail] = useState(initialEmail ?? "");
  const [savedEmail, setSavedEmail] = useState(initialEmail ?? "");

  useEffect(() => {
    let cancelled = false;

    if (initialEmail !== undefined) {
      return () => {
        cancelled = true;
      };
    }

    getOwnAccount(token)
      .then((account) => {
        if (cancelled) return;
        setEmail(account.email);
        setSavedEmail(account.email);
        onEmailChanged?.(account.email);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load account settings.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialEmail, token, onEmailChanged]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    const nextEmail = email.trim().toLowerCase();

    setError("");
    setSuccess("");
    if (newPassword && newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    if (!newPassword && confirmPassword) {
      setError("Enter a new password before confirming it.");
      return;
    }
    if (!newPassword && nextEmail === savedEmail.toLowerCase()) {
      setError("There are no account changes to save.");
      return;
    }

    const formElement = event.currentTarget;
    setIsSubmitting(true);
    try {
      await updateOwnAccount(
        token,
        currentPassword,
        nextEmail,
        newPassword || undefined,
      );
      setSavedEmail(nextEmail);
      setEmail(nextEmail);
      onEmailChanged?.(nextEmail);
      formElement.reset();
      setSuccess("Account settings updated successfully.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not update account settings.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(form: HTMLFormElement | null) {
    const currentPassword = String(
      new FormData(form ?? undefined).get("currentPassword") ?? "",
    );

    setError("");
    setSuccess("");
    if (!currentPassword) {
      setError("Enter your current password to delete your account.");
      return;
    }
    if (!window.confirm("Delete your account permanently? This cannot be undone.")) {
      return;
    }

    setIsSubmitting(true);
    try {
      await deleteOwnAccount(token, currentPassword);
      onAccountDeleted?.();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not delete account.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <AdminModal
      title="Account settings"
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isSubmitting ? "Saving..." : "Save changes"}
      submitDisabled={isLoading || isSubmitting}
      extraActions={
        allowDelete ? (
          <button
            className="admin-button admin-button--danger"
            disabled={isLoading || isSubmitting}
            onClick={(event) => handleDelete(event.currentTarget.form)}
            style={{ marginRight: "auto" }}
            type="button"
          >
            Delete account
          </button>
        ) : null
      }
    >
      <label className="admin-field">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError("");
            setSuccess("");
          }}
          required
          maxLength={120}
          disabled={isLoading || isSubmitting}
        />
      </label>

      <label className="admin-field">
        Current password
        <input
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          disabled={isLoading || isSubmitting}
        />
      </label>

      <label className="admin-field">
        New password (leave blank to keep current)
        <input
          name="newPassword"
          type="password"
          minLength={8}
          autoComplete="new-password"
          disabled={isLoading || isSubmitting}
        />
      </label>

      <label className="admin-field">
        Confirm new password
        <input
          name="confirmPassword"
          type="password"
          minLength={8}
          autoComplete="new-password"
          disabled={isLoading || isSubmitting}
        />
      </label>

      {error && <p className="admin-form-error" role="alert">{error}</p>}
      {success && <p className="admin-form-success" role="status">{success}</p>}
    </AdminModal>
  );
}

export default AccountSettingsModal;
