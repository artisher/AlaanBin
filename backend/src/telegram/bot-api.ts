import net from "net";
import { botToken } from "./config";

// Node gives each address only 250 ms to connect by default; one slow moment then fails the whole call
net.setDefaultAutoSelectFamilyAttemptTimeout(1500);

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
    const signal = AbortSignal.timeout(timeoutMs);
    for (let attempt = 1; ; attempt++) {
        try {
            const res = await fetch(`https://api.telegram.org/bot${botToken()}/${method}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(params),
                signal,
            });
            data = await res.json();
            break;
        } catch (err: any) {
            // a short network hiccup must not cost a payment: try once more within the same time limit
            if (attempt === 1 && !signal.aborted) continue;
            // a new error on purpose: the original one may carry the URL, which contains the bot token
            throw new Error(`Telegram ${method}: no valid answer (${err?.cause?.code || err?.name || "error"})`);
        }
    }
    if (!data?.ok) {
        const code = Number(data?.error_code) || 0;
        if (!code || code >= 500) throw new Error(`Telegram ${method}: server error ${code}`);
        throw new BotApiError(method, code, String(data.description || ""));
    }
    return data.result;
};
