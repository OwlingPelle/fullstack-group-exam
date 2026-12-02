
import type { APIGatewayProxyHandlerV2 } from "aws-lambda";
import middy from "@middy/core";
import httpErrorHandler from "@middy/http-error-handler";
import { authenticateUser, requireAdmin } from "../middlewares/authenticate.mjs";
import {
  saveMenuItem,
  deleteMenuItem,
  type MenuItem,
} from "../services/menu.mjs";

const createMenuHandler: APIGatewayProxyHandlerV2 = async (event) => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Missing menu item" }),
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
        body: JSON.stringify({ message: "Invalid menu item" }),
      };
    }
    const item = parsed as MenuItem;

    if (
      !item.itemId ||
      !item.title ||
      !item.description ||
      typeof item.price !== "number" ||
      !Number.isFinite(item.price) ||
      item.price <= 0 ||
      (item.color !== undefined && typeof item.color !== "string") ||
      (item.category !== "food" && item.category !== "drinks")
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Invalid menu item" }),
      };
    }

    await saveMenuItem(item);

    return {
      statusCode: 200,
      body: JSON.stringify(item),
    };
  } catch (error) {
    console.error("Could not save menu item:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Could not save menu item" }),
    };
  }
};

const removeMenuHandler: APIGatewayProxyHandlerV2 = async (event) => {
  try {
    const id = event.pathParameters?.id;

    if (!id) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Missing menu item ID" }),
      };
    }

    await deleteMenuItem(id);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Menu item deleted" }),
    };
  } catch (error) {
    console.error("Could not delete menu item:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Could not delete menu item" }),
    };
  }
};

export const createMenu = middy(createMenuHandler)
  .use(authenticateUser())
  .use(requireAdmin())
  .use(httpErrorHandler());

export const removeMenu = middy(removeMenuHandler)
  .use(authenticateUser())
  .use(requireAdmin())
  .use(httpErrorHandler());
