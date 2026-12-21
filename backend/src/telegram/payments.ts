import crypto from "crypto";
import mongoose from "mongoose";
import { User } from "../models/User";
import { BotApiError, type BotApi } from "./bot-api";
import { maskEmail } from "./linking";
import { TelegramLink, TelegramOrder, TelegramPayment, modelsReady } from "./models";
import { findPlan, plansFor } from "./plans";

export const CURRENCY = "XTR";
const DAY = 24 * 60 * 60 * 1000;
const ORDER_LIFETIME = 60 * 60 * 1000;
const REUSE_MIN_LEFT = 10 * 60 * 1000;

type SuccessfulPayment = {
    currency: string;
    total_amount: number;
    invoice_payload: string;
    telegram_payment_charge_id: string;
};

/**
 * Creates (or reuses) an invoice link. Price and length always come from the server's plan list.
 * Without a telegramId (website) any Telegram account may pay, but only this site account gets the days.
 */
export async function createInvoice(
    api: BotApi,
    user: { _id: unknown; email: string; role?: string | null },
    planId: unknown,
    telegramId?: number
) {
    const plan = plansFor(user.role).find((p) => p.id === planId);
    if (!plan) return null;
    await modelsReady();

    const open = await TelegramOrder.findOne({
        user: user._id as any,
        telegramId: telegramId ?? null, // null also matches "not set"
        planId: plan.id,
        stars: plan.stars,
        days: plan.days,
        status: "pending",
        invoiceLink: { $exists: true },
        expiresAt: { $gt: new Date(Date.now() + REUSE_MIN_LEFT) },
    });
    if (open) return open.invoiceLink!;

    const order = await TelegramOrder.create({
        payload: crypto.randomBytes(24).toString("hex"),
        user: user._id as any,
        telegramId,
        planId: plan.id,
        days: plan.days,
        stars: plan.stars,
        expiresAt: new Date(Date.now() + ORDER_LIFETIME),
    });
    const account = telegramId ? "" : ` برای حساب ${maskEmail(user.email)}.`;
    const link: string = await api("createInvoiceLink", {
        title: `الان‌بین | ${plan.title}`,
        description: `${plan.days.toLocaleString("fa-IR")} روز دسترسی کامل به فیلم‌ها، سریال‌ها و پخش زنده. بدون تمدید خودکار.${account}`.slice(0, 255),
        payload: order.payload,
        provider_token: "",
        currency: CURRENCY,
        prices: [{ label: plan.title, amount: plan.stars }],
    });
    order.invoiceLink = link;
    await order.save();
    return link;
}

/** Returns null when the payment may go ahead, otherwise the message Telegram shows to the buyer. */
export async function checkPreCheckout(query: {
    from: { id: number };
    currency: string;
    total_amount: number;
    invoice_payload: string;
}): Promise<string | null> {
    const order = await TelegramOrder.findOne({ payload: String(query.invoice_payload) });
    if (!order) return "این سفارش پیدا نشد. لطفاً از داخل الان‌بین دوباره خرید کنید.";
    if (order.status !== "pending") return "این سفارش قبلاً پرداخت شده است.";
    if (order.expiresAt <= new Date()) return "زمان این سفارش تمام شده است. لطفاً دوباره خرید کنید.";
    if (order.telegramId && order.telegramId !== query.from.id) return "این سفارش برای حساب تلگرام دیگری ساخته شده است.";
    if (query.currency !== CURRENCY || query.total_amount !== order.stars || !findPlan(order.planId)) {
        return "مبلغ سفارش درست نیست. لطفاً دوباره خرید کنید.";
    }
    const [link, user] = await Promise.all([
        order.telegramId ? TelegramLink.exists({ telegramId: order.telegramId, user: order.user }) : true,
        User.exists({ _id: order.user }),
    ]);
    if (!user) return "این حساب الان‌بین دیگر وجود ندارد.";
    if (!link) return "حساب الان‌بین شما به این تلگرام وصل نیست. اول حساب را وصل کنید.";
    return null;
}

export type PaymentResult =
    | { kind: "activated"; expiresAt: Date; days: number }
    | { kind: "review"; reason: string }
    | { kind: "duplicate" };

/**
 * The only place that activates a paid subscription. The payment record and the new expiry date are
 * written in one transaction, and chargeId is unique, so a repeated event can never add days twice.
 */
export async function recordPayment(telegramId: number, p: SuccessfulPayment): Promise<PaymentResult> {
    await modelsReady();
    const chargeId = String(p.telegram_payment_charge_id || "");
    if (!chargeId) throw new Error("successful_payment without a charge id");

    let result: PaymentResult = { kind: "duplicate" };
    try {
        await mongoose.connection.transaction(async (session) => {
            const order = await TelegramOrder.findOne({ payload: String(p.invoice_payload) }).session(session);
            const user = order ? await User.findById(order.user).session(session) : null;

            // an expired or already paid order is fine here: this is a new, real charge and must be honoured
            const reason = !order
                ? "unknown order"
                : p.currency !== CURRENCY || p.total_amount !== order.stars
                  ? "wrong amount"
                  : order.telegramId && order.telegramId !== telegramId
                    ? "different payer"
                    : !user
                      ? "site account deleted"
                      : null;

            await TelegramPayment.create(
                [
                    {
                        chargeId,
                        order: order?._id,
                        user: order?.user,
                        telegramId,
                        planId: order?.planId,
                        days: order?.days,
                        stars: p.total_amount,
                        currency: p.currency,
                        payload: p.invoice_payload,
                        status: reason ? "review" : "paid",
                        reviewReason: reason ?? undefined,
                        activated: !reason,
                    },
                ],
                { session }
            );

            if (reason) {
                result = { kind: "review", reason };
                return;
            }

            // keep the days the user still has
            const from = Math.max(Date.now(), user!.subscriptionExpireDate?.getTime() ?? 0);
            const expiresAt = new Date(from + order!.days * DAY);
            await User.updateOne(
                { _id: user!._id },
                { $set: { subscriptionExpireDate: expiresAt, hasActiveSubscription: true } },
                { session }
            );
            await TelegramOrder.updateOne({ _id: order!._id }, { $set: { status: "paid" } }, { session });
            result = { kind: "activated", expiresAt, days: order!.days };
        });
    } catch (err: any) {
        if (err?.code === 11000 && err?.keyPattern?.chargeId) return { kind: "duplicate" };
        throw err;
    }
    return result;
}

/** Marks a payment refunded and takes its days back, once, however often it is called. */
export async function finishRefund(chargeId: string, adminId?: unknown) {
    await mongoose.connection.transaction(async (session) => {
        const payment = await TelegramPayment.findOneAndUpdate(
            { chargeId, status: { $ne: "refunded" } },
            { $set: { status: "refunded", refundedAt: new Date(), ...(adminId ? { refundedBy: adminId as any } : {}) } },
            { session, returnDocument: "before" }
        );
        if (!payment?.activated || !payment.days) return;

        const user = await User.findById(payment.user).session(session);
        if (!user?.subscriptionExpireDate) return;
        const expiresAt = new Date(user.subscriptionExpireDate.getTime() - payment.days * DAY);
        await User.updateOne(
            { _id: user._id },
            { $set: { subscriptionExpireDate: expiresAt, hasActiveSubscription: expiresAt > new Date() } },
            { session }
        );
    });
}

export type RefundResult =
    | { ok: true }
    | { ok: false; reason: "not-found" | "already-refunded" | "rejected" | "unknown"; detail?: string };

export async function refundPayment(api: BotApi, paymentId: string, adminId: unknown): Promise<RefundResult> {
    if (!mongoose.isValidObjectId(paymentId)) return { ok: false, reason: "not-found" };

    // "refunding" may be retried: after a lost answer, Telegram tells us if it was already refunded
    const payment = await TelegramPayment.findOneAndUpdate(
        { _id: paymentId, status: { $ne: "refunded" } },
        { $set: { status: "refunding" } },
        { returnDocument: "before" }
    );
    if (!payment) {
        const exists = await TelegramPayment.exists({ _id: paymentId });
        return { ok: false, reason: exists ? "already-refunded" : "not-found" };
    }

    try {
        await api("refundStarPayment", {
            user_id: payment.telegramId,
            telegram_payment_charge_id: payment.chargeId,
        });
    } catch (err) {
        if (!(err instanceof BotApiError)) {
            // no clear answer: stay in "refunding" so nobody believes it is settled
            console.error("refund: no clear answer from Telegram:", err instanceof Error ? err.message : "error");
            return { ok: false, reason: "unknown" };
        }
        if (!/ALREADY_REFUNDED/i.test(err.description)) {
            await TelegramPayment.updateOne(
                { _id: payment._id, status: "refunding" },
                { $set: { status: payment.activated ? "paid" : "review" } }
            );
            return { ok: false, reason: "rejected", detail: err.description };
        }
    }

    await finishRefund(payment.chargeId, adminId);
    return { ok: true };
}
