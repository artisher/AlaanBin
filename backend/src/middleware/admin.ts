import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { tokenMatchesUser } from "../lib/auth-utils";

export const adminMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                message: "احراز هویت نشده",
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET!
        ) as {
            id: string;
            role: string;
            tv?: number;
        };

        const user = await User.findById(decoded.id);

        if (!user || !tokenMatchesUser(decoded, user)) {
            return res.status(401).json({
                message: "احراز هویت نشده",
            });
        }

        if (user.role !== "admin") {
            return res.status(403).json({
                message: "دسترسی غیرمجاز",
            });
        }

        next();
    } catch (err) {
        return res.status(401).json({
            message: "توکن نامعتبر است",
        });
    }
};
