import crypto from "crypto";
import { User } from "../models/User";
import { TelegramLink, TelegramLinkToken, modelsReady } from "./models";
import type { TelegramUser } from "./init-data";

export const LINK_TOKEN_MINUTES = 10;
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
const isDuplicateKey = (err: any) => err?.code === 11000;

export type LinkStatus = "linked" | "invalid" | "telegram-taken" | "account-taken";
/** user and planId are set only when the accounts are linked. */
export type LinkResult = { status: LinkStatus; user?: unknown; planId?: string };

/** A new token replaces the user's older ones. */
export async function createLinkToken(userId: unknown, planId?: string) {
    await modelsReady();
    const token = crypto.randomBytes(32).toString("base64url");
    await TelegramLinkToken.deleteMany({ user: userId as any });
    await TelegramLinkToken.create({
        tokenHash: hashToken(token),
        user: userId as any,
        planId,
        expiresAt: new Date(Date.now() + LINK_TOKEN_MINUTES * 60 * 1000),
    });
    return token;
}

/** Reserves a token for the first Telegram account that opens it and returns the site user to confirm. */
export async function claimLinkToken(token: string, telegramId: number) {
    if (!TOKEN_RE.test(token)) return null;
    const doc = await TelegramLinkToken.findOneAndUpdate(
        {
            tokenHash: hashToken(token),
            expiresAt: { $gt: new Date() },
            $or: [{ claimedBy: { $exists: false } }, { claimedBy: telegramId }],
        },
        { $set: { claimedBy: telegramId } },
        { returnDocument: "after" }
    );
    return doc ? User.findById(doc.user) : null;
}

/** Uses the token up (also when linking then fails) and links the two accounts. */
export async function consumeLinkToken(token: unknown, tg: TelegramUser): Promise<LinkResult> {
    if (typeof token !== "string" || !TOKEN_RE.test(token)) return { status: "invalid" };
    await modelsReady();
    const doc = await TelegramLinkToken.findOneAndDelete({
        tokenHash: hashToken(token),
        expiresAt: { $gt: new Date() },
        $or: [{ claimedBy: { $exists: false } }, { claimedBy: tg.id }],
    });
    if (!doc || !(await User.exists({ _id: doc.user }))) return { status: "invalid" };
    const linked: LinkResult = { status: "linked", user: doc.user, planId: doc.planId ?? undefined };

    // an old link of a deleted site account must not block this person forever
    const current = await TelegramLink.findOne({ telegramId: tg.id });
    if (current && !current.user.equals(doc.user)) {
        if (await User.exists({ _id: current.user })) return { status: "telegram-taken" };
        await TelegramLink.deleteOne({ _id: current._id });
    } else if (current) {
        return linked;
    }

    try {
        await TelegramLink.create({ telegramId: tg.id, user: doc.user, username: tg.username });
        return linked;
    } catch (err: any) {
        if (!isDuplicateKey(err)) throw err;
        return { status: err.keyPattern?.user ? "account-taken" : "telegram-taken" };
    }
}

export async function findLinkedUser(telegramId: number) {
    const link = await TelegramLink.findOne({ telegramId });
    return link ? User.findById(link.user) : null;
}

export const maskEmail = (email: string) => {
    const [name, domain] = email.split("@");
    return `${name.slice(0, 2)}***@${domain ?? ""}`;
};
