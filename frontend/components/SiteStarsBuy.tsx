"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Star, X } from "lucide-react";
import { useAuth } from "@/app/providers/AuthProvider";
import { fa } from "@/lib/plans";
import { errorText, fetchExpiry, loadStarPlans, telegramApi } from "@/lib/telegram";

const POLL_MS = 4000;
const POLL_LIMIT = 15 * 60 * 1000;

type Pending = { url: string; before: string | null };

/** Website (outside Telegram): pays a plan with Stars in the Telegram app and shows the result here. */
export default function SiteStarsBuy({ planId, primary }: { planId: string; primary?: boolean }) {
    const { user, loading, refreshUser } = useAuth();
    const router = useRouter();
    const [stars, setStars] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);
    const [pending, setPending] = useState<Pending | null>(null);

    useEffect(() => {
        if (loading) return;
        // when Telegram payments are off the button simply stays away; WhatsApp is still there
        loadStarPlans(user?.email)
            .then((plans) => setStars(plans.find((p) => p.id === planId)?.stars ?? null))
            .catch(() => {});
    }, [planId, user?.email, loading]);

    useEffect(() => {
        if (!pending) return;
        const started = Date.now();
        let active = true;
        const timer = setInterval(async () => {
            if (Date.now() - started > POLL_LIMIT) return clearInterval(timer);
            if (document.hidden) return;
            const now = await fetchExpiry().catch(() => pending.before);
            if (!active || !now || now === pending.before) return;
            active = false;
            clearInterval(timer);
            setPending(null);
            toast.success("اشتراک شما فعال شد. پخش زنده ممکن است تا یک دقیقه دیگر باز شود.", { duration: 8000 });
            await refreshUser();
            router.refresh();
        }, POLL_MS);
        return () => {
            active = false;
            clearInterval(timer);
        };
    }, [pending, refreshUser, router]);

    if (stars === null) return null;

    const style = `tv-focus flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-semibold transition-[transform,background-color,border-color] duration-200 hover:scale-[1.02] disabled:cursor-wait disabled:opacity-60 ${
        primary ? "bg-[#14c78b] text-[#0B0F14]" : "border border-white/15 text-white hover:border-white/30 hover:bg-white/[0.04]"
    }`;
    const label = (
        <>
            <Star size={17} className={primary ? "fill-current" : "fill-[#f0c36d] text-[#f0c36d]"} />
            خرید با {fa(stars)} Stars
        </>
    );

    if (!user && !loading) {
        return (
            <Link href="/login" data-tv-focus className={style}>
                {label}
            </Link>
        );
    }

    const buy = async () => {
        // opened right away: browsers block a window that opens only after the server has answered
        const win = window.open("", "_blank");
        if (win) win.opener = null;
        setBusy(true);
        try {
            const before = await fetchExpiry();
            const { url } = await telegramApi<{ url: string }>("/invoice", { method: "POST", body: { planId, site: true } });
            setPending({ url, before });
            if (win) win.location.href = url;
        } catch (err) {
            win?.close();
            toast.error(errorText(err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={buy}
                disabled={busy || loading}
                data-tv-focus
                data-umami-event="buy-stars-click"
                data-umami-event-plan={planId}
                className={style}
            >
                {busy ? "لطفاً صبر کنید..." : label}
            </button>

            {/* outside the plan card: its hover movement and clipping would cut the dialog */}
            {pending && createPortal(
                <div
                    dir="rtl"
                    role="dialog"
                    aria-modal="true"
                    aria-label="پرداخت در تلگرام"
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-5 text-white"
                >
                    <div className="relative w-full max-w-md rounded-lg border border-white/10 bg-[#11151c] p-6 text-center">
                        <button
                            type="button"
                            onClick={() => setPending(null)}
                            aria-label="بستن"
                            className="absolute left-3 top-3 cursor-pointer p-2 text-white/50 hover:text-white"
                        >
                            <X size={18} />
                        </button>
                        <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-[#14c78b]" />
                        <h2 className="mt-4 text-lg font-semibold">پرداخت را در تلگرام کامل کنید</h2>
                        <p className="mt-2 text-sm leading-7 text-white/60">
                            فاکتور در تلگرام باز می‌شود و همان‌جا پرداخت می‌کنید. پرداخت یک‌باره است و خودکار تمدید
                            نمی‌شود. بعد از پرداخت به این صفحه برگردید؛ اشتراک خودکار فعال می‌شود.
                        </p>
                        <a
                            href={pending.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-5 flex h-12 items-center justify-center rounded-md bg-[#14c78b] text-sm font-semibold text-[#0B0F14]"
                        >
                            باز کردن تلگرام
                        </a>
                        <p className="mt-4 text-xs text-white/45">
                            با پرداخت،{" "}
                            <Link href="/terms" target="_blank" className="text-[#14c78b] hover:underline">
                                قوانین و مقررات
                            </Link>{" "}
                            را می‌پذیرید.
                        </p>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}
