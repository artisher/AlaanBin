import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { clearAuthCookie, hasActiveSubscription, tokenMatchesUser } from "../lib/auth-utils";

const checkSubscription = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                code: "AUTH_REQUIRED",
                message: "ابتدا وارد حساب شوید",
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET!
        ) as {
            id: string;
            tv?: number;
        };

        const user = await User.findById(decoded.id);

        if (!user) {
            clearAuthCookie(res);

            return res.status(401).json({
                success: false,
                code: "ACCOUNT_DELETED",
                message: "حساب کاربری حذف شده است",
            });
        }

        if (!tokenMatchesUser(decoded, user)) {
            clearAuthCookie(res);

            return res.status(401).json({
                success: false,
                code: "SESSION_EXPIRED",
                message: "لطفاً دوباره وارد شوید",
            });
        }

        // admins always pass; everyone else needs a non-expired subscription
        if (!hasActiveSubscription(user)) {
            return res.status(403).json({
                success: false,
                code: "SUBSCRIPTION_REQUIRED",
                message: "اشتراک شما منقضی شده است",
            });
        }

        next();
    } catch (err) {
        return res.status(401).json({
            success: false,
            code: "INVALID_TOKEN",
            message: "توکن نامعتبر است",
        });
    }
};

export default checkSubscription;
