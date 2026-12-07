"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = require("../models/User");
const auth_utils_1 = require("../lib/auth-utils");
const checkSubscription = async (req, res, next) => {
    try {
        const token = req.cookies.token;
        if (!token) {
            return res.status(401).json({
                success: false,
                code: "AUTH_REQUIRED",
                message: "ابتدا وارد حساب شوید",
            });
        }
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        const user = await User_1.User.findById(decoded.id);
        if (!user) {
            (0, auth_utils_1.clearAuthCookie)(res);
            return res.status(401).json({
                success: false,
                code: "ACCOUNT_DELETED",
                message: "حساب کاربری حذف شده است",
            });
        }
        if (!(0, auth_utils_1.tokenMatchesUser)(decoded, user)) {
            (0, auth_utils_1.clearAuthCookie)(res);
            return res.status(401).json({
                success: false,
                code: "SESSION_EXPIRED",
                message: "لطفاً دوباره وارد شوید",
            });
        }
        // admins always pass; everyone else needs a non-expired subscription
        if (!(0, auth_utils_1.hasActiveSubscription)(user)) {
            return res.status(403).json({
                success: false,
                code: "SUBSCRIPTION_REQUIRED",
                message: "اشتراک شما منقضی شده است",
            });
        }
        next();
    }
    catch (err) {
        return res.status(401).json({
            success: false,
            code: "INVALID_TOKEN",
            message: "توکن نامعتبر است",
        });
    }
};
exports.default = checkSubscription;
