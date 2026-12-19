import { botToken } from "./config";

/** Telegram answered and said no. Any other error means we don't know what happened. */
export class BotApiError extends Error {
    constructor(
        readonly method: string,
        readonly code: number,
        readonly description: string
    ) {
        super(`Telegram ${method} failed: ${code} ${description}`);
    }
}

export type BotApi = (method: string, params: Record<string, unknown>, timeoutMs?: number) => Promise<any>;

export const callBotApi: BotApi = async (method, params, timeoutMs = 10_000) => {
    let data: any;
    try {
        const res = await fetch(`https://api.telegram.org/bot${botToken()}/${method}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(params),
            signal: AbortSignal.timeout(timeoutMs),
        });
        data = await res.json();
    } catch (err) {
        // a new error on purpose: the original one may carry the URL, which contains the bot token
        throw new Error(`Telegram ${method}: no valid answer (${err instanceof Error ? err.name : "error"})`);
    }
    if (!data?.ok) {
        const code = Number(data?.error_code) || 0;
        if (!code || code >= 500) throw new Error(`Telegram ${method}: server error ${code}`);
        throw new BotApiError(method, code, String(data.description || ""));
    }
    return data.result;
};
