import type {
  CustomerAccount,
  StaffAccount,
} from "../types/account.types";
import { authorizationHeaders } from "./auth";

const API_URL = import.meta.env.VITE_API_URL;

async function getRoleAccounts(
  role: "staff" | "customer",
  token: string,
): Promise<CustomerAccount[]> {
  const response = await fetch(`${API_URL}/${role}-accounts`, {
    headers: authorizationHeaders(token),
  });

  if (!response.ok) {
    throw new Error(`Could not fetch ${role} accounts`);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error(`The backend ${role} accounts response is invalid`);
  }

  return data.map((item): CustomerAccount => {
    if (
      typeof item !== "object" ||
      item === null ||
      !("username" in item) ||
      typeof item.username !== "string" ||
      !("email" in item) ||
      typeof item.email !== "string"
    ) {
      throw new Error(`The backend ${role} accounts response is invalid`);
    }

    return {
      username: item.username,
      email: item.email,
    };
  });
}

export const getStaffAccounts = (
  token: string,
): Promise<StaffAccount[]> => getRoleAccounts("staff", token);

export const getCustomerAccounts = (
  token: string,
): Promise<CustomerAccount[]> => getRoleAccounts("customer", token);

export async function updateManagedAccount(
  username: string,
  email: string,
  newPassword: string | undefined,
  token: string,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/accounts/${encodeURIComponent(username)}`,
    {
      method: "PATCH",
      headers: {
        ...authorizationHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        ...(newPassword ? { newPassword } : {}),
      }),
    },
  );

  if (!response.ok) {
    const data: unknown = await response.json();
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : "Could not update account";
    throw new Error(message);
  }
}

export async function deleteStaffAccount(
  username: string,
  token: string,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/staff-accounts/${encodeURIComponent(username)}`,
    {
      method: "DELETE",
      headers: authorizationHeaders(token),
    },
  );

  if (!response.ok) {
    throw new Error("Could not remove staff account");
  }
}
