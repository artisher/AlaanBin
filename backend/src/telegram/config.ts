// Read at call time: server.ts loads .env only after its imports have run.
export const botToken = () => process.env.TELEGRAM_BOT_TOKEN || "";
export const webhookSecret = () => process.env.TELEGRAM_WEBHOOK_SECRET || "";
export const botUsername = () => process.env.TELEGRAM_BOT_USERNAME || "AlanBinBot";
export const siteUrl = () => (process.env.CLIENT_URL || "https://alanbin.com").replace(/\/+$/, "");
export const telegramEnabled = () => !!botToken() && !!webhookSecret();
export const SUPPORT_EMAIL = "support@alanbin.com";
