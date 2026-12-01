import type { MiddlewareObj } from "@middy/core";
import createError from "http-errors";
import type { JwtPayload } from "jsonwebtoken";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { verifyToken } from "../utils/jwt.mjs";

type AuthenticatedEvent = APIGatewayProxyEventV2 & {
    user?: string | JwtPayload;
};

export const authenticateUser = (): MiddlewareObj<AuthenticatedEvent> => ({
    before: (request) => {
        const headers = request.event.headers ?? {};
        const authHeader = headers.authorization ??
            Object.entries(headers).find(([name]) => name.toLowerCase() === "authorization")?.[1];
        if (!authHeader) {
            throw createError(401, "Token is missing");
        }

        const [scheme, token, ...extra] = authHeader.trim().split(/\s+/);
        if (scheme?.toLowerCase() !== "bearer" || !token || extra.length > 0) {
            throw createError(401, "Token is missing");
        }

        request.event.user = verifyToken(token);
    }
});

export const requireAdmin = (): MiddlewareObj<AuthenticatedEvent> => ({
    before: (request) => {
        const user = request.event.user;
        if (
            typeof user !== "object" ||
            user === null ||
            user.role !== "admin" ||
            typeof user.username !== "string" ||
            !user.username.trim()
        ) {
            throw createError(403, "Admin access is required");
        }
    }
});

export const requireRole = (role: "customer" | "staff"): MiddlewareObj<AuthenticatedEvent> => ({
    before: (request) => {
        const user = request.event.user;
        if (
            typeof user !== "object" ||
            user === null ||
            user.role !== role ||
            typeof user.username !== "string" ||
            !user.username.trim()
        ) {
            throw createError(403, `${role} access is required`);
        }
    }
});

export const getAuthenticatedUsername = (event: APIGatewayProxyEventV2): string => {
    const user = (event as AuthenticatedEvent).user;
    if (
        typeof user !== "object" ||
        user === null ||
        typeof user.username !== "string" ||
        !user.username.trim()
    ) {
        throw createError(401, "Authenticated username is missing");
    }
    return user.username;
};