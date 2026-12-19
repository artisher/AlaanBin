"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Send } from "lucide-react";
import { errorText, linkThisTelegram, telegramApi, useInTelegram } from "@/lib/telegram";

type LinkState = { linked: boolean; username?: string | null };

/** Account page: connect or disconnect Telegram. Stays hidden while the feature is off on the server. */
export default function TelegramLinkCard() {
    const inTelegram = useInTelegram();
    const [link, setLink] = useState<LinkState | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const load = () =>
            telegramApi<LinkState>("/link")
                .then(setLink)
                .catch(() => {});
        load();
        // coming back from the bot: show the new state
        window.addEventListener("focus", load);
        return () => window.removeEventListener("focus", load);
    }, []);

    if (!link) return null;

    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        try {
            await action();
        } catch (err) {
            toast.error(errorText(err));
        } finally {
            setBusy(false);
        }
    };

    const connect = () =>
        run(async () => {
            if (inTelegram) {
                await linkThisTelegram();
                setLink({ linked: true });
                toast.success("حساب شما به این تلگرام وصل شد.");
            } else {
                const { url } = await telegramApi<{ url: string }>("/link-token", { method: "POST", body: {} });
                window.location.href = url;
            }
        });

    const disconnect = () => {
        if (!window.confirm("اتصال تلگرام قطع شود؟ اشتراک شما تغییری نمی‌کند.")) return;
        void run(async () => {
            await telegramApi("/link", { method: "DELETE" });
            setLink({ linked: false });
        });
    };

    return (
        <div dir="rtl" className="bg-[#0B0F14] px-5 pb-16 text-white sm:px-8">
            <section className="mx-auto flex max-w-6xl flex-col gap-4 rounded-lg border border-white/[0.07] bg-[#11151c] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <Send size={20} className="shrink-0 text-[#14c78b]" />
                    <div>
                        <h2 className="font-semibold">تلگرام</h2>
                        <p className="mt-1 text-sm leading-6 text-white/50">
                            {link.linked ? (
                                <>
                                    این حساب به تلگرام وصل است{link.username && <>: <bdi dir="ltr">@{link.username}</bdi></>}
                                </>
                            ) : (
                                "حساب خود را وصل کنید تا داخل تلگرام هم تماشا کنید. لینک اتصال ۱۰ دقیقه اعتبار دارد."
                            )}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={link.linked ? disconnect : connect}
                    disabled={busy}
                    className={`h-11 shrink-0 cursor-pointer rounded-md px-6 text-sm font-semibold disabled:cursor-wait disabled:opacity-60 ${
                        link.linked ? "border border-white/15 text-white" : "bg-[#14c78b] text-[#0B0F14]"
                    }`}
                >
                    {link.linked ? "قطع اتصال" : "اتصال تلگرام"}
                </button>
            </section>
        </div>
    );
}
