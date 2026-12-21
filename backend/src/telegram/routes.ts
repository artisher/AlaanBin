import crypto from "crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { issueAuthCookie, tokenMatchesUser } from "../lib/auth-utils";
import { adminMiddleware } from "../middleware/admin";
import { User } from "../models/User";
import { callBotApi, type BotApi } from "./bot-api";
import { handleUpdate } from "./bot";
import { botToken, botUsername, telegramEnabled, webhookSecret } from "./config";
import { verifyInitData } from "./init-data";
import { LINK_TOKEN_MINUTES, consumeLinkToken, createLinkToken, findLinkedUser } from "./linking";
import { TelegramLink, TelegramPayment } from "./models";
import { createInvoice, refundPayment } from "./payments";
import { plansFor } from "./plans";

const sameSecret = (given: unknown, expected: string) => {
    const hash = (s: string) => crypto.createHash("sha256").update(s).digest();
    return typeof given === "string" && !!expected && crypto.timingSafeEqual(hash(given), hash(expected));
};

const limiter = (limit: number) =>
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: { message: "درخواست‌ها زیاد بود. لطفاً چند دقیقه دیگر دوباره امتحان کنید." },
    });

async function currentUser(req: Request) {
    try {
        const decoded = jwt.verify(req.cookies?.token, process.env.JWT_SECRET!) as { id: string; tv?: number };
        const user = await User.findById(decoded.id);
        return user && tokenMatchesUser(decoded, user) ? user : null;
    } catch {
        return null;
    }
}

async function requireUser(req: Request, res: Response, next: NextFunction) {
    const user = await currentUser(req);
    if (user) {
        res.locals.user = user;
        return next();
    }
    return res.status(401).json({ code: "AUTH_REQUIRED", message: "ابتدا وارد حساب شوید" });
}

const LINK_ERRORS = {
    invalid: "زمان اتصال تمام شد. لطفاً دوباره امتحان کنید.",
    "telegram-taken": "این تلگرام قبلاً به یک حساب دیگر وصل شده است.",
    "account-taken": "این حساب قبلاً به یک تلگرام دیگر وصل شده است.",
} as const;

export function createTelegramRouter(api: BotApi = callBotApi) {
    const router = Router();

    router.use((_req, res, next) => {
        if (!telegramEnabled()) return res.status(503).json({ message: "پرداخت تلگرام فعال نیست" });
        next();
    });

    router.post("/webhook", async (req, res) => {
        if (!sameSecret(req.get("X-Telegram-Bot-Api-Secret-Token"), webhookSecret())) {
            return res.status(401).end();
        }
        try {
            await handleUpdate(api, req.body);
            return res.status(200).end();
        } catch (err) {
            // anything but 2xx makes Telegram send the payment event again
            console.error("telegram webhook failed:", err);
            return res.status(500).end();
        }
    });

    // admins also get the test plan
    router.get("/plans", async (req, res) => {
        const user = req.cookies?.token ? await currentUser(req) : null;
        res.set("Cache-Control", "no-store").json({ plans: plansFor(user?.role) });
    });

    // Mini App start: signs a linked user in
    router.post("/auth", limiter(60), async (req, res) => {
        const tg = verifyInitData(req.body?.initData, botToken());
        if (!tg) {
            return res.status(401).json({ code: "INIT_DATA_INVALID", message: "اطلاعات تلگرام معتبر نیست. الان‌بین را ببندید و دوباره باز کنید." });
        }
        const user = await findLinkedUser(tg.id);
        if (!user) return res.json({ linked: false, signedIn: false });
        // a Telegram account alone must never open the admin panel
        if (user.role === "admin") return res.json({ linked: true, signedIn: false });
        issueAuthCookie(res, user);
        return res.json({ linked: true, signedIn: true });
    });

    router.get("/link", requireUser, async (_req, res) => {
        const link = await TelegramLink.findOne({ user: res.locals.user._id });
        res.json({ linked: !!link, username: link?.username ?? null });
    });

    router.post("/link-token", limiter(20), requireUser, async (_req, res) => {
        const token = await createLinkToken(res.locals.user._id);
        res.set("Cache-Control", "no-store").json({
            token,
            url: `https://t.me/${botUsername()}?start=${token}`,
            minutes: LINK_TOKEN_MINUTES,
        });
    });

    // Mini App: the signed-in user's fresh token + Telegram's signed data
    router.post("/link", limiter(20), async (req, res) => {
        const tg = verifyInitData(req.body?.initData, botToken());
        const result = tg ? await consumeLinkToken(req.body?.token, tg) : "invalid";
        if (result === "linked") return res.json({ linked: true });
        return res.status(result === "invalid" ? 400 : 409).json({ message: LINK_ERRORS[result] });
    });

    router.delete("/link", requireUser, async (_req, res) => {
        await TelegramLink.deleteOne({ user: res.locals.user._id });
        res.json({ linked: false });
    });

    router.post("/invoice", limiter(30), requireUser, async (req, res) => {
        // website: no linked Telegram needed. Mini App: only the linked account may pay.
        const site = req.body?.site === true;
        const link = site ? null : await TelegramLink.findOne({ user: res.locals.user._id });
        if (!site && !link) return res.status(409).json({ code: "NOT_LINKED", message: "اول حساب خود را به تلگرام وصل کنید." });
        try {
            const url = await createInvoice(api, res.locals.user, req.body?.planId, link?.telegramId);
            if (!url) return res.status(400).json({ message: "این پلن وجود ندارد" });
            return res.json({ url });
        } catch (err) {
            console.error("invoice failed:", err instanceof Error ? err.message : "error");
            return res.status(502).json({ message: "ساخت فاکتور انجام نشد. لطفاً دوباره امتحان کنید." });
        }
    });

    router.get("/admin/payments", adminMiddleware, async (_req, res) => {
        const payments = await TelegramPayment.find()
            .sort({ createdAt: -1 })
            .limit(200)
            .select("chargeId user telegramId planId days stars status reviewReason refundedAt createdAt")
            .populate({ path: "user", model: User, select: "fullName email" });
        res.json({ payments });
    });

    router.post("/admin/payments/:id/refund", adminMiddleware, requireUser, async (req, res) => {
        const result = await refundPayment(api, String(req.params.id), res.locals.user._id);
        if (result.ok) return res.json({ message: "بازپرداخت انجام شد" });
        const [status, message] = {
            "not-found": [404, "پرداخت پیدا نشد"],
            "already-refunded": [409, "این پرداخت قبلاً بازپرداخت شده است"],
            rejected: [502, `تلگرام بازپرداخت را قبول نکرد: ${result.detail}`],
            unknown: [502, "جواب روشنی از تلگرام نیامد. کمی بعد دوباره «بازپرداخت» را بزنید؛ پول دو بار برگردانده نمی‌شود."],
        }[result.reason] as [number, string];
        return res.status(status).json({ message });
    });

    return router;
}
