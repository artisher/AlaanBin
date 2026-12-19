/**
 * One-time bot setup (commands, menu button, webhook). Changes the live bot, so run it by hand
 * after the site is deployed:  node dist/telegram/setup.js
 */
import dotenv from "dotenv";
import { callBotApi } from "./bot-api";
import { siteUrl, telegramEnabled, webhookSecret } from "./config";

dotenv.config();

async function main() {
    if (!telegramEnabled()) throw new Error("TELEGRAM_BOT_TOKEN or TELEGRAM_WEBHOOK_SECRET is missing in .env");

    await callBotApi("setMyCommands", {
        commands: [
            { command: "start", description: "باز کردن الان‌بین" },
            { command: "paysupport", description: "پشتیبانی پرداخت و بازپرداخت" },
            { command: "support", description: "پشتیبانی" },
            { command: "terms", description: "قوانین و مقررات" },
        ],
    });
    await callBotApi("setChatMenuButton", {
        menu_button: { type: "web_app", text: "الان‌بین", web_app: { url: `${siteUrl()}/tg` } },
    });
    await callBotApi("setWebhook", {
        url: `${siteUrl()}/api/telegram/webhook`,
        secret_token: webhookSecret(),
        allowed_updates: ["message", "callback_query", "pre_checkout_query"],
    });

    const me = await callBotApi("getMe", {});
    const info = await callBotApi("getWebhookInfo", {});
    console.log(`@${me.username} -> ${info.url}`);
}

main().catch((err) => {
    console.error(err instanceof Error ? err.message : "setup failed");
    process.exit(1);
});
