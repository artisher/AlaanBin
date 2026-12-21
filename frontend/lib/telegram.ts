"use client";

import { useSyncExternalStore } from "react";
import { TELEGRAM_SCRIPT } from "./telegram-scripts";

type InvoiceStatus = "paid" | "cancelled" | "failed" | "pending";

type TelegramWebApp = {
    initData: string;
    ready: () => void;
    expand: () => void;
    setHeaderColor?: (color: string) => void;
    setBackgroundColor?: (color: string) => void;
    disableVerticalSwipes?: () => void;
    isVersionAtLeast: (version: string) => boolean;
    openInvoice: (url: string, callback: (status: InvoiceStatus) => void) => void;
    BackButton: { show: () => void; hide: () => void; onClick: (cb: () => void) => void; offClick: (cb: () => void) => void };
};

declare global {
    interface Window {
        Telegram?: { WebApp?: TelegramWebApp };
    }
}

export const TELEGRAM_BOT = process.env.NEXT_PUBLIC_TELEGRAM_BOT || "AlanBinBot";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

const noSubscription = () => () => {};
/** Display only. Nothing on the server trusts this. */
export const useInTelegram = () =>
    useSyncExternalStore(
        noSubscription,
        () => document.documentElement.dataset.tg === "1",
        () => false
    );

let loading: Promise<TelegramWebApp | null> | undefined;
/** Telegram's script is loaded only inside Telegram; it keeps its start data in sessionStorage. */
export function loadWebApp() {
    if (window.Telegram?.WebApp) return Promise.resolve(window.Telegram.WebApp);
    loading ??= new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = TELEGRAM_SCRIPT;
        script.onload = () => resolve(window.Telegram?.WebApp ?? null);
        script.onerror = () => {
            loading = undefined;
            resolve(null);
        };
        document.head.appendChild(script);
    });
    return loading;
}

/** Calls /api/telegram/*; throws an Error with the server's Persian message. */
export async function telegramApi<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
    let res: Response;
    try {
        res = await fetch(`${API_URL}/api/telegram${path}`, {
            method: options.method ?? "GET",
            credentials: "include",
            cache: "no-store",
            headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
            body: options.body === undefined ? undefined : JSON.stringify(options.body),
        });
    } catch {
        throw new Error("ارتباط با سرور برقرار نشد. لطفاً دوباره امتحان کنید.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "خطایی رخ داد. لطفاً دوباره امتحان کنید.");
    return data as T;
}

export type StarPlan = { id: string; title: string; days: number; stars: number };

let starPlans: { email?: string; plans: Promise<StarPlan[]> } | undefined;
/** Asked once per signed-in user, also when several buttons need it. Admins get an extra plan, so a login asks again. */
export function loadStarPlans(email?: string) {
    if (!starPlans || starPlans.email !== email) {
        const plans = telegramApi<{ plans: StarPlan[] }>("/plans").then((data) => data.plans);
        const entry = { email, plans };
        plans.catch(() => {
            if (starPlans === entry) starPlans = undefined;
        });
        starPlans = entry;
    }
    return starPlans.plans;
}

/** End date of the signed-in user's subscription; it changes when a payment has been activated. */
export async function fetchExpiry(): Promise<string | null> {
    const res = await fetch(`${API_URL}/api/auth/me`, { credentials: "include", cache: "no-store" });
    return res.ok ? ((await res.json()).user?.subscriptionExpireDate ?? null) : null;
}

/** Links the signed-in site account to the Telegram account that opened the Mini App. */
export async function linkThisTelegram() {
    const app = await loadWebApp();
    if (!app?.initData) throw new Error("الان‌بین را ببندید و دوباره از داخل ربات باز کنید.");
    const { token } = await telegramApi<{ token: string }>("/link-token", { method: "POST", body: {} });
    await telegramApi("/link", { method: "POST", body: { token, initData: app.initData } });
}

export const errorText = (err: unknown) => (err instanceof Error ? err.message : "خطایی رخ داد.");
