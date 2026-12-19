import { Request as SupportRequest } from "../models/Request";
import { SUPPORT_EMAIL, siteUrl } from "./config";
import { BotApiError, type BotApi } from "./bot-api";
import { claimLinkToken, consumeLinkToken, findLinkedUser, maskEmail } from "./linking";
import { TelegramPayment } from "./models";
import { checkPreCheckout, createInvoice, finishRefund, recordPayment } from "./payments";
import { findPlan } from "./plans";

// Telegram cancels the payment after 10 seconds, so the check may use 5 and the answer 4.
const CHECK_TIMEOUT = 5_000;
const ANSWER_TIMEOUT = 4_000;
const PAY_SUPPORT_PER_DAY = 3;

const openButton = () => ({
    inline_keyboard: [[{ text: "🎬 باز کردن الان‌بین", web_app: { url: `${siteUrl()}/tg` } }]],
});

const faDate = (d: Date) =>
    d.toLocaleDateString("fa-IR-u-ca-gregory", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

/** Chat messages are a courtesy: a failure must never make Telegram repeat a payment event. */
async function say(api: BotApi, chatId: number, text: string, extra: Record<string, unknown> = {}) {
    try {
        await api("sendMessage", { chat_id: chatId, text, ...extra });
    } catch (err) {
        console.error("telegram message failed:", err instanceof Error ? err.message : "error");
    }
}

async function answerPreCheckout(api: BotApi, query: any, timeoutMs: number) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const retry = "الان امکان بررسی سفارش نیست. لطفاً چند دقیقه دیگر دوباره امتحان کنید.";
    let problem: string | null;
    try {
        problem = await Promise.race([
            checkPreCheckout(query),
            new Promise<string>((resolve) => {
                timer = setTimeout(() => resolve(retry), timeoutMs);
            }),
        ]);
    } catch (err) {
        console.error("pre-checkout check failed:", err);
        problem = retry;
    } finally {
        clearTimeout(timer);
    }
    await api(
        "answerPreCheckoutQuery",
        { pre_checkout_query_id: query.id, ok: !problem, ...(problem && { error_message: problem }) },
        ANSWER_TIMEOUT
    );
}

async function onSuccessfulPayment(api: BotApi, message: any) {
    const result = await recordPayment(message.from.id, message.successful_payment);
    if (result.kind === "activated") {
        await say(
            api,
            message.chat.id,
            `✅ پرداخت انجام شد و ${result.days.toLocaleString("fa-IR")} روز به اشتراک شما اضافه شد.\nاعتبار تا: ${faDate(result.expiresAt)}`,
            { reply_markup: openButton() }
        );
    } else if (result.kind === "review") {
        console.error("telegram payment needs review:", result.reason);
        await say(
            api,
            message.chat.id,
            "پرداخت شما ثبت شد، ولی اشتراک خودکار فعال نشد. پشتیبانی آن را بررسی می‌کند. برای پیگیری /paysupport را بفرستید."
        );
    }
}

async function onPaySupport(api: BotApi, message: any, text: string) {
    const chatId = message.chat.id;
    if (!text) {
        return say(
            api,
            chatId,
            `پشتیبانی پرداخت الان‌بین\n\nمشکل را بعد از دستور بنویسید. مثلاً:\n/paysupport پرداخت کردم ولی اشتراکم فعال نشد\n\nیا به ${SUPPORT_EMAIL} ایمیل بزنید. درخواست بازپرداخت هم از همین راه بررسی می‌شود.\n\nپشتیبانی تلگرام و @BotSupport نمی‌توانند درباره‌ی خریدهای این ربات کمک کنند.`
        );
    }

    const page = `telegram:${message.from.id}`;
    const recent = await SupportRequest.countDocuments({
        page,
        createdAt: { $gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    if (recent >= PAY_SUPPORT_PER_DAY) {
        return say(api, chatId, `پیام‌های قبلی شما ثبت شده و بررسی می‌شود. برای پیام بیشتر به ${SUPPORT_EMAIL} ایمیل بزنید.`);
    }

    const [user, last] = await Promise.all([
        findLinkedUser(message.from.id),
        TelegramPayment.findOne({ telegramId: message.from.id }).sort({ createdAt: -1 }),
    ]);
    await SupportRequest.create({
        type: "contact",
        user: user?._id ?? null,
        name: user?.fullName ?? String(message.from.first_name || "").slice(0, 80),
        email: user?.email ?? "",
        subject: "پشتیبانی پرداخت تلگرام",
        message: `${text.slice(0, 2000)}\n\nTelegram ID: ${message.from.id}${message.from.username ? ` (@${message.from.username})` : ""}\nLast payment: ${last ? `${last.stars} Stars, ${last.status}, ${last.chargeId}` : "-"}`,
        page,
    });
    return say(api, chatId, "پیام شما ثبت شد. پشتیبانی الان‌بین آن را بررسی می‌کند و جواب می‌دهد.");
}

async function onStart(api: BotApi, message: any, token: string) {
    const chatId = message.chat.id;
    if (token) {
        const user = await claimLinkToken(token, message.from.id);
        if (!user) {
            return say(api, chatId, "این لینک اتصال منقضی یا استفاده شده است. از صفحه‌ی حساب کاربری در سایت یک لینک تازه بگیرید.");
        }
        return say(
            api,
            chatId,
            `این تلگرام به حساب الان‌بین زیر وصل شود؟\n\n${maskEmail(user.email)}\n\nاگر این حساب شما نیست، تأیید نکنید.`,
            { reply_markup: { inline_keyboard: [[{ text: "✅ بله، حساب من است", callback_data: `link:${token}` }]] } }
        );
    }
    return say(api, chatId, "به الان‌بین خوش آمدید 🎬\nفیلم، سریال و پخش زنده را همین‌جا داخل تلگرام ببینید.", {
        reply_markup: openButton(),
    });
}

const LINK_MESSAGES = {
    linked: "✅ حساب شما وصل شد. حالا می‌توانید داخل تلگرام تماشا کنید و اشتراک بخرید.",
    invalid: "این لینک اتصال منقضی یا استفاده شده است. از صفحه‌ی حساب کاربری یک لینک تازه بگیرید.",
    "telegram-taken": "این تلگرام قبلاً به یک حساب دیگر وصل شده است. اول آن حساب را از صفحه‌ی حساب کاربری جدا کنید.",
    "account-taken": "این حساب الان‌بین قبلاً به یک تلگرام دیگر وصل شده است. اول آن را از صفحه‌ی حساب کاربری جدا کنید.",
} as const;

async function onCallback(api: BotApi, query: any) {
    // stop the button's loading state; too late or repeated answers don't matter
    await api("answerCallbackQuery", { callback_query_id: query.id }).catch(() => {});
    if (typeof query.data !== "string" || !query.data.startsWith("link:")) return;
    const { status, user, planId } = await consumeLinkToken(query.data.slice("link:".length), query.from);
    if (status !== "linked") return say(api, query.from.id, LINK_MESSAGES[status]);

    // the customer came from "buy" on the website: go straight on to the payment
    const plan = findPlan(planId);
    const invoice = plan && (await createInvoice(api, user, query.from.id, plan.id).catch(() => null));
    if (plan && invoice) {
        const price = `${plan.stars.toLocaleString("fa-IR")} Stars`;
        return say(
            api,
            query.from.id,
            `✅ حساب شما وصل شد.\n\n${plan.title}: ${price}\nپرداخت یک‌باره است و خودکار تمدید نمی‌شود. با پرداخت، قوانین الان‌بین را می‌پذیرید:\n${siteUrl()}/terms`,
            {
                link_preview_options: { is_disabled: true },
                reply_markup: { inline_keyboard: [[{ text: `⭐ پرداخت ${price}`, url: invoice }]] },
            }
        );
    }
    return say(api, query.from.id, LINK_MESSAGES.linked, { reply_markup: openButton() });
}

/** Handles one update. Throws only when Telegram should send the update again. */
export async function handleUpdate(api: BotApi, update: any, checkTimeoutMs = CHECK_TIMEOUT) {
    if (update?.pre_checkout_query) {
        try {
            await answerPreCheckout(api, update.pre_checkout_query, checkTimeoutMs);
        } catch (err) {
            // sending it again would be pointless: the 10 seconds are over by then
            console.error("pre-checkout answer failed:", err instanceof Error ? err.message : "error");
        }
        return;
    }

    const message = update?.message;
    if (message?.successful_payment) return onSuccessfulPayment(api, message);
    if (message?.refunded_payment) return finishRefund(String(message.refunded_payment.telegram_payment_charge_id));

    try {
        if (update?.callback_query) return await onCallback(api, update.callback_query);
        if (message?.chat?.type !== "private" || !message.from || typeof message.text !== "string") return;

        const match = message.text.match(/^\/([a-z]+)(?:@\w+)?(?:\s+([\s\S]+))?$/i);
        const argument = match?.[2]?.trim() ?? "";
        switch (match?.[1].toLowerCase()) {
            case "start":
                return await onStart(api, message, argument);
            case "paysupport":
                return await onPaySupport(api, message, argument);
            case "support":
                return await say(api, message.chat.id, `پشتیبانی الان‌بین: ${SUPPORT_EMAIL}\nبرای مشکل پرداخت /paysupport را بفرستید.`);
            case "terms":
                return await say(api, message.chat.id, `قوانین و مقررات الان‌بین:\n${siteUrl()}/terms`);
            default:
                return await say(api, message.chat.id, "برای تماشا یا خرید اشتراک، الان‌بین را باز کنید.", { reply_markup: openButton() });
        }
    } catch (err) {
        console.error("telegram update failed:", err instanceof BotApiError ? err.message : err);
    }
}
