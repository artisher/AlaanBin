import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

/** One Telegram account <-> one site account. */
const linkSchema = new mongoose.Schema({
    telegramId: { type: Number, required: true, unique: true },
    user: { type: ObjectId, ref: "User", required: true, unique: true },
    username: String,
    linkedAt: { type: Date, default: Date.now },
});

/** Short-lived, single-use. Only the SHA-256 hash of the token is stored. */
const linkTokenSchema = new mongoose.Schema({
    tokenHash: { type: String, required: true, unique: true },
    user: { type: ObjectId, ref: "User", required: true, index: true },
    // the first Telegram account that opens the link; nobody else can use it afterwards
    claimedBy: Number,
    // set when the link was started by a purchase on the website: the bot then sends the invoice
    planId: String,
    // Mongo removes old documents on its own; the code still checks the time itself
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

const orderSchema = new mongoose.Schema(
    {
        payload: { type: String, required: true, unique: true },
        user: { type: ObjectId, ref: "User", required: true, index: true },
        telegramId: { type: Number, required: true },
        planId: { type: String, required: true },
        days: { type: Number, required: true },
        stars: { type: Number, required: true },
        status: { type: String, enum: ["pending", "paid"], default: "pending" },
        invoiceLink: String,
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true }
);

/** One document per real Telegram charge. The unique chargeId makes activation happen once. */
const paymentSchema = new mongoose.Schema(
    {
        chargeId: { type: String, required: true, unique: true },
        order: { type: ObjectId, ref: "TelegramOrder" },
        user: { type: ObjectId, ref: "User", index: true },
        telegramId: { type: Number, required: true },
        planId: String,
        days: Number,
        stars: { type: Number, required: true },
        currency: { type: String, required: true },
        payload: String,
        // review: money arrived but did not match an order, so nothing was activated
        status: { type: String, enum: ["paid", "review", "refunding", "refunded"], required: true },
        reviewReason: String,
        activated: { type: Boolean, default: false },
        refundedAt: Date,
        refundedBy: { type: ObjectId, ref: "User" },
    },
    { timestamps: true }
);

export const TelegramLink = mongoose.model("TelegramLink", linkSchema);
export const TelegramLinkToken = mongoose.model("TelegramLinkToken", linkTokenSchema);
export const TelegramOrder = mongoose.model("TelegramOrder", orderSchema);
export const TelegramPayment = mongoose.model("TelegramPayment", paymentSchema);

/** Waits until the unique indexes exist: the "never twice" guarantees depend on them. */
export const modelsReady = () =>
    Promise.all([TelegramLink.init(), TelegramLinkToken.init(), TelegramOrder.init(), TelegramPayment.init()]);
