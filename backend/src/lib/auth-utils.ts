import type { Response } from "express";
import jwt from "jsonwebtoken";

export const AUTH_COOKIE_MAX_AGE = 1000 * 60 * 60 * 24 * 30;

// Read at call time: server.ts loads .env (APP_ENV) only after its imports have run.
const isProduction = () => process.env.APP_ENV === "production";

const cookieBase = () => ({
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProduction(),
    ...(isProduction() && { domain: ".alanbin.com" }),
    path: "/",
});

type AuthUser = {
    _id: unknown;
    role?: string | null;
    tokenVersion?: number | null;
    subscriptionExpireDate?: Date | string | null;
};

/** Admins never need a subscription; everyone else needs a future expiry date. */
export const hasActiveSubscription = (user: AuthUser | null | undefined) => {
    if (!user) return false;
    if (user.role === "admin") return true;
    if (!user.subscriptionExpireDate) return false;
    return new Date(user.subscriptionExpireDate) > new Date();
};

/** A token is only valid while its version matches the user's (bumped on password change). */
export const tokenMatchesUser = (decoded: { tv?: number }, user: AuthUser) =>
    (decoded.tv ?? 0) === (user.tokenVersion ?? 0);

export const issueAuthCookie = (res: Response, user: AuthUser) => {
    const token = jwt.sign(
        { id: String(user._id), role: user.role, tv: user.tokenVersion ?? 0 },
        process.env.JWT_SECRET!,
        { expiresIn: "30d" }
    );
    res.cookie("token", token, { ...cookieBase(), maxAge: AUTH_COOKIE_MAX_AGE });
};

export const clearAuthCookie = (res: Response) => {
    res.clearCookie("token", cookieBase());
    // also remove a host-only "token" cookie (issued without the .alanbin.com domain on 2026-12-07)
    if (isProduction()) {
        res.clearCookie("token", { httpOnly: true, sameSite: "lax", path: "/" });
    }
};

/** Never let a request body value become a Mongo operator object. */
export const str = (v: unknown, max = 200) =>
    typeof v === "string" ? v.trim().slice(0, max) : "";

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Case-insensitive exact email match (some older accounts were stored with capitals). */
export const emailQuery = (email: string) => ({
    email: { $regex: `^${escapeRegex(email)}$`, $options: "i" },
});

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
