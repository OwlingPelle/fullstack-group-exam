import jwt from 'jsonwebtoken';
import createError from 'http-errors';

type TokenPayload = {
    username: string;
    role: string;
};

export type OrderTrackingTokenPayload = {
    username: string;
    role: "customer";
    purpose: "order-tracking";
};

const getJwtSecret = (): string => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw createError(500, 'JWT_SECRET is not configured');
    }
    if (Buffer.byteLength(secret, 'utf8') < 32) {
        throw createError(500, 'JWT_SECRET must be at least 32 bytes');
    }
    return secret;
};

export const signToken = (payload: TokenPayload): string => {
    return jwt.sign(payload, getJwtSecret(), { expiresIn: '1h' });
}

export const verifyToken = (token: string): string | jwt.JwtPayload => {
    const secret = getJwtSecret();
    try {
        return jwt.verify(token, secret);
    } catch {
        throw createError(401, 'Invalid token');
    }
}

export const signOrderTrackingToken = (username: string): string =>
    jwt.sign(
        { username, role: "customer", purpose: "order-tracking" },
        getJwtSecret(),
        { expiresIn: "5m" },
    );

export const verifyOrderTrackingToken = (token: string): OrderTrackingTokenPayload => {
    const payload = verifyToken(token);
    if (
        typeof payload !== "object" ||
        payload === null ||
        typeof payload.username !== "string" ||
        payload.role !== "customer" ||
        payload.purpose !== "order-tracking"
    ) {
        throw createError(401, "Invalid order tracking token");
    }
    return {
        username: payload.username,
        role: "customer",
        purpose: "order-tracking",
    };
};