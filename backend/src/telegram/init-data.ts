import crypto from "crypto";

export type TelegramUser = { id: number; username?: string; first_name?: string };

const MAX_AGE_SECONDS = 60 * 60;
const MAX_CLOCK_SKEW_SECONDS = 60;

/**
 * Checks Telegram.WebApp.initData as described in
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 * Returns the Telegram user, or null when anything is wrong.
 */
export function verifyInitData(initData: unknown, token: string, now = Date.now()): TelegramUser | null {
    if (typeof initData !== "string" || !initData || initData.length > 8192 || !token) return null;

    const params = new URLSearchParams(initData);
    const keys = [...params.keys()];
    if (new Set(keys).size !== keys.length) return null;

    const hash = params.get("hash") || "";
    if (!/^[a-f0-9]{64}$/.test(hash)) return null;

    const checkString = keys
        .filter((k) => k !== "hash")
        .sort()
        .map((k) => `${k}=${params.get(k)}`)
        .join("\n");
    const secretKey = crypto.createHmac("sha256", "WebAppData").update(token).digest();
    const expected = crypto.createHmac("sha256", secretKey).update(checkString).digest();
    if (!crypto.timingSafeEqual(expected, Buffer.from(hash, "hex"))) return null;

    const authDate = Number(params.get("auth_date"));
    const age = now / 1000 - authDate;
    if (!Number.isInteger(authDate) || age > MAX_AGE_SECONDS || age < -MAX_CLOCK_SKEW_SECONDS) return null;

    try {
        const user = JSON.parse(params.get("user") || "");
        if (!Number.isSafeInteger(user?.id) || user.id <= 0 || user.is_bot) return null;
        return { id: user.id, username: user.username, first_name: user.first_name };
    } catch {
        return null;
    }
}
