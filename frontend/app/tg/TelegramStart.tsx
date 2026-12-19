"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Link2, Send } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { TELEGRAM_BOT, errorText, linkThisTelegram, loadWebApp, telegramApi } from "@/lib/telegram";

type State = "loading" | "outside" | "new" | "can-link" | "error";

const primary =
    "tv-focus flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#14c78b] text-sm font-semibold text-[#0B0F14] disabled:cursor-wait disabled:opacity-70";
const secondary =
    "flex h-12 w-full cursor-pointer items-center justify-center rounded-md border border-white/15 text-sm font-semibold text-white hover:bg-white/[0.04]";

// a full page load, so every page sees the new login
const goHome = () => window.location.replace("/home");

export default function TelegramStart() {
    const [state, setState] = useState<State>("loading");
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const app = await loadWebApp();
                if (!app?.initData) return active && setState("outside");
                const result = await telegramApi<{ linked: boolean; signedIn: boolean }>("/auth", {
                    method: "POST",
                    body: { initData: app.initData },
                });
                if (result.signedIn) return goHome();

                const me = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/auth/me`, {
                    credentials: "include",
                    cache: "no-store",
                });
                const user = me.ok ? (await me.json()).user : null;
                if (!active) return;
                if (result.linked) return user ? goHome() : window.location.replace("/login");
                setEmail(user?.email ?? "");
                setState(user ? "can-link" : "new");
            } catch (err) {
                if (!active) return;
                setError(errorText(err));
                setState("error");
            }
        })();
        return () => {
            active = false;
        };
    }, []);

    const link = async () => {
        setBusy(true);
        setError("");
        try {
            await linkThisTelegram();
            goHome();
        } catch (err) {
            setError(errorText(err));
            setBusy(false);
        }
    };

    const subtitle = {
        loading: "در حال ورود...",
        outside: "این صفحه فقط داخل تلگرام کار می‌کند.",
        new: "با حساب الان‌بین خود وارد شوید یا یک حساب تازه بسازید.",
        "can-link": "حساب خود را به این تلگرام وصل کنید تا دفعه‌ی بعد خودکار وارد شوید.",
        error: "ورود انجام نشد.",
    }[state];

    return (
        <AuthShell tag="TELEGRAM" title="الان‌بین در تلگرام" subtitle={subtitle} footer="فیلم، سریال و پخش زنده، همه یک‌جا">
            <div className="space-y-3" aria-live="polite">
                {state === "loading" && (
                    <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-[#14c78b]" />
                )}
                {state === "outside" && (
                    <a href={`https://t.me/${TELEGRAM_BOT}`} className={primary}>
                        <Send size={17} />
                        باز کردن ربات الان‌بین
                    </a>
                )}
                {state === "new" && (
                    <>
                        <Link href="/login" className={primary}>
                            ورود به حساب
                        </Link>
                        <Link href="/register" className={secondary}>
                            ساخت حساب تازه
                        </Link>
                    </>
                )}
                {state === "can-link" && (
                    <>
                        <p className="truncate text-center text-sm text-white/60" dir="ltr">
                            {email}
                        </p>
                        <button type="button" onClick={link} disabled={busy} className={primary}>
                            <Link2 size={17} />
                            {busy ? "در حال اتصال..." : "اتصال به این تلگرام"}
                        </button>
                        <button type="button" onClick={goHome} className={secondary}>
                            فعلاً نه
                        </button>
                    </>
                )}
                {error && <p className="text-center text-sm leading-7 text-red-300">{error}</p>}
                {state === "error" && (
                    <button type="button" onClick={() => window.location.reload()} className={secondary}>
                        تلاش دوباره
                    </button>
                )}
            </div>
        </AuthShell>
    );
}
