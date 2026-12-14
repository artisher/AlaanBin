import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { isOnTrial } from "../lib/auth-utils";

/**
 * Channels that are for paying subscribers only: free-trial users get 403 TRIAL_NOT_ALLOWED.
 * Login and subscription checks are still done by the route's own middleware.
 */
const blockTrialUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const token = req.cookies.token;
        if (!token) return next();
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string };
        const user = await User.findById(decoded.id).select("role subscriptionExpireDate trialStartedAt");
        if (isOnTrial(user)) {
            return res.status(403).json({
                success: false,
                code: "TRIAL_NOT_ALLOWED",
                message: "این شبکه در دوره تست رایگان در دسترس نیست",
            });
        }
        next();
    } catch {
        next();
    }
};

export default blockTrialUsers;
