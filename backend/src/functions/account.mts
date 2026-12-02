
import type { APIGatewayProxyHandlerV2 } from "aws-lambda";
import middy from "@middy/core";
import httpErrorHandler from "@middy/http-error-handler";
import {
  authenticateUser,
  getAuthenticatedUsername,
  requireAdmin,
} from "../middlewares/authenticate.mjs";
import { z } from "zod";
import { comparePassword, hashPassword } from "../utils/bcrypt.mjs";
import {
  getCustomerAccounts,
  deleteOwnAccount,
  deleteStaffAccount,
  getStaffAccounts,
  getUser,
  updateAccountAsAdmin,
  updateUserSettings,
} from "../services/users.mjs";

import {
  getAdminAccount,
  saveAdminAccount,
} from "../services/account.mjs";

const accountSettingsSchema = z.object({
  currentPassword: z.string().min(1),
  email: z.email(),
  newPassword: z.string().optional(),
});

const managedAccountSettingsSchema = z.object({
  email: z.email(),
  newPassword: z.string().optional(),
});

function getErrorResponse(error: unknown, fallback: string) {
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
}

const getOwnAccountImpl: APIGatewayProxyHandlerV2 = async (event) => {
  try {
    const username = getAuthenticatedUsername(event);
    const user = await getUser(username);
    if (!user) {
      return {
        statusCode: 404,
        body: JSON.stringify({ message: "Account not found" }),
      };
    }
    return {
      statusCode: 200,
      body: JSON.stringify({
        username: user.username,
        email: user.email ?? "",
        role: user.role,
      }),
    };
  } catch (error) {
    console.error("Could not load account settings:", error);
    return getErrorResponse(error, "Could not load account settings");
  }
};

const updateOwnAccountImpl: APIGatewayProxyHandlerV2 = async (event) => {
  if (!event.body) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Request body is required" }),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(event.body);
  } catch {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Invalid JSON in request body" }),
    };
  }

  const result = accountSettingsSchema.safeParse(parsed);
  if (!result.success) {
    return {
      statusCode: 400,
      body: JSON.stringify({
        message: result.error.issues[0]?.message ?? "Invalid account settings",
      }),
    };
  }

  const { currentPassword, newPassword } = result.data;
  const email = result.data.email.trim().toLowerCase();
  if (
    newPassword !== undefined &&
    (newPassword.length < 8 || Buffer.byteLength(newPassword, "utf8") > 72)
  ) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "New password must be between 8 and 72 bytes" }),
    };
  }

  try {
    const username = getAuthenticatedUsername(event);
    const user = await getUser(username);
    if (!user || !(await comparePassword(currentPassword, user.password))) {
      return {
        statusCode: 401,
        body: JSON.stringify({ message: "Current password is incorrect" }),
      };
    }

    await updateUserSettings(
      username,
      email,
      newPassword ? await hashPassword(newPassword) : undefined,
    );
    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Account settings updated" }),
    };
  } catch (error) {
    console.error("Could not update account settings:", error);
    return getErrorResponse(error, "Could not update account settings");
  }
};

const updateManagedAccountImpl: APIGatewayProxyHandlerV2 = async (event) => {
  const username = event.pathParameters?.username;
  if (!username) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Account username is required" }),
    };
  }
  if (!event.body) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Request body is required" }),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(event.body);
  } catch {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Invalid JSON in request body" }),
    };
  }

  const result = managedAccountSettingsSchema.safeParse(parsed);
  if (!result.success) {
    return {
      statusCode: 400,
      body: JSON.stringify({
        message: result.error.issues[0]?.message ?? "Invalid account settings",
      }),
    };
  }

  const { newPassword } = result.data;
  if (
    newPassword !== undefined &&
    newPassword !== "" &&
    (newPassword.length < 8 || Buffer.byteLength(newPassword, "utf8") > 72)
  ) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "New password must be between 8 and 72 bytes" }),
    };
  }

  try {
    await updateAccountAsAdmin(
      username,
      result.data.email.trim().toLowerCase(),
      newPassword ? await hashPassword(newPassword) : undefined,
    );
    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Account settings updated" }),
    };
  } catch (error) {
    console.error("Could not update managed account:", error);
    return getErrorResponse(error, "Could not update account settings");
  }
};

const getStaffAccountsImpl: APIGatewayProxyHandlerV2 = async () => {
  try {
    const accounts = await getStaffAccounts();
    return {
      statusCode: 200,
      body: JSON.stringify(accounts),
    };
  } catch (error) {
    console.error("Could not load staff accounts:", error);
    return getErrorResponse(error, "Could not load staff accounts");
  }
};

const getCustomerAccountsImpl: APIGatewayProxyHandlerV2 = async () => {
  try {
    const accounts = await getCustomerAccounts();
    return {
      statusCode: 200,
      body: JSON.stringify(accounts),
    };
  } catch (error) {
    console.error("Could not load customer accounts:", error);
    return getErrorResponse(error, "Could not load customer accounts");
  }
};

const getAdminAccountImpl: APIGatewayProxyHandlerV2 = async (
  event
) => {
  try {
    const username = getAuthenticatedUsername(event);
    const account = await getAdminAccount(username);

    return {
      statusCode: 200,
      body: JSON.stringify(account ?? {
        id: username,
        name: username,
        email: "",
        role: "admin",
      }),
    };
  } catch (error) {
    console.error("Could not get admin account:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Could not get admin account" }),
    };
  }
};

const saveAdminAccountImpl: APIGatewayProxyHandlerV2 = async (
  event
) => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Request body is required" }),
      };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(event.body);
    } catch {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Invalid JSON in request body" }),
      };
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Invalid admin account" }),
      };
    }
    const account = parsed as { name?: string; email?: string };

    if (
      typeof account.name !== "string" ||
      !account.name.trim() ||
      typeof account.email !== "string" ||
      !account.email.trim()
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Name and email are required" }),
      };
    }

    await saveAdminAccount({
      id: getAuthenticatedUsername(event),
      name: account.name,
      email: account.email,
      role: "admin",
    });

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Admin account saved" }),
    };
  } catch (error) {
    console.error("Could not save admin account:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Could not save admin account" }),
    };
  }
};

export const getAdminAccountHandler = middy(getAdminAccountImpl)
  .use(authenticateUser())
  .use(requireAdmin())
  .use(httpErrorHandler());

export const saveAdminAccountHandler = middy(saveAdminAccountImpl)
  .use(authenticateUser())
  .use(requireAdmin())
  .use(httpErrorHandler());

export const getOwnAccountHandler = middy(getOwnAccountImpl)
  .use(authenticateUser())
  .use(httpErrorHandler());

export const updateOwnAccountHandler = middy(updateOwnAccountImpl)
  .use(authenticateUser())
  .use(httpErrorHandler());

export const updateManagedAccountHandler = middy(updateManagedAccountImpl)
  .use(authenticateUser())
  .use(requireAdmin())
  .use(httpErrorHandler());

export const getStaffAccountsHandler = middy(getStaffAccountsImpl)
  .use(authenticateUser())
  .use(requireAdmin())
  .use(httpErrorHandler());

export const getCustomerAccountsHandler = middy(getCustomerAccountsImpl)
  .use(authenticateUser())
  .use(requireAdmin())
  .use(httpErrorHandler());

const deleteStaffAccountImpl: APIGatewayProxyHandlerV2 = async (event) => {
  const username = event.pathParameters?.username;
  if (!username) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Account username is required" }),
    };
  }

  await deleteStaffAccount(username);
  return {
    statusCode: 200,
    body: JSON.stringify({ message: "Staff account removed" }),
  };
};

export const deleteStaffAccountHandler = middy(deleteStaffAccountImpl)
  .use(authenticateUser())
  .use(requireAdmin())
  .use(httpErrorHandler());

const deleteOwnAccountSchema = z.object({
  currentPassword: z.string().min(1),
});

const deleteOwnAccountImpl: APIGatewayProxyHandlerV2 = async (event) => {
  if (!event.body) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Request body is required" }),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(event.body);
  } catch {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Invalid JSON in request body" }),
    };
  }

  const result = deleteOwnAccountSchema.safeParse(parsed);
  if (!result.success) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Current password is required" }),
    };
  }

  const username = getAuthenticatedUsername(event);
  const user = await getUser(username);
  if (!user || !(await comparePassword(result.data.currentPassword, user.password))) {
    return {
      statusCode: 401,
      body: JSON.stringify({ message: "Current password is incorrect" }),
    };
  }

  await deleteOwnAccount(username);
  return {
    statusCode: 200,
    body: JSON.stringify({ message: "Account deleted" }),
  };
};

export const deleteOwnAccountHandler = middy(deleteOwnAccountImpl)
  .use(authenticateUser())
  .use(httpErrorHandler());
