"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Star } from "lucide-react";
import { useAuth } from "@/app/providers/AuthProvider";
import { fa } from "@/lib/plans";
import { errorText, linkThisTelegram, loadWebApp, telegramApi, useInTelegram } from "@/lib/telegram";

type StarPlan = { id: string; title: string; days: number; stars: number };

const expiry = async () => {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/auth/me`, { credentials: "include", cache: "no-store" });
    return res.ok ? ((await res.json()).user?.subscriptionExpireDate ?? null) : null;
};

/** The payment event reaches our server separately, normally within a second or two. */
async function waitForActivation(before: string | null) {
    for (let i = 0; i < 15; i++) {
        const now = await expiry().catch(() => before);
        if (now !== before) return true;
        await new Promise((r) => setTimeout(r, 1500));
    }
    return false;
}

/** Only rendered inside Telegram, where Stars is the only payment method. */
export default function StarsPlans() {
    const inTelegram = useInTelegram();
    const { user, loading, refreshUser } = useAuth();
    const router = useRouter();
    const [plans, setPlans] = useState<StarPlan[] | null>(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState<string | null>(null);

    useEffect(() => {
        if (!inTelegram) return;
        telegramApi<{ plans: StarPlan[] }>("/plans")
            .then((data) => setPlans(data.plans))
            .catch((err) => setError(errorText(err)));
    }, [inTelegram]);

    if (!inTelegram) return null;

    const finish = async (status: string, before: string | null) => {
        if (status === "paid" || status === "pending") {
            const done = await waitForActivation(before);
            if (done) {
                await refreshUser();
                router.refresh();
                toast.success("اشتراک شما فعال شد. پخش زنده ممکن است تا یک دقیقه دیگر باز شود.", { duration: 6000 });
            } else {
                toast("پرداخت در حال بررسی است. نتیجه را در گفتگوی ربات می‌بینید.", { duration: 8000 });
            }
        } else if (status === "failed") {
            toast.error("پرداخت انجام نشد.");
        }
        setBusy(null);
    };

    const buy = async (planId: string) => {
        setBusy(planId);
        try {
            const app = await loadWebApp();
            if (!app?.isVersionAtLeast("6.1")) throw new Error("برای پرداخت، تلگرام خود را به‌روز کنید.");
            const { linked } = await telegramApi<{ linked: boolean }>("/link");
            if (!linked) await linkThisTelegram();
            const before = await expiry();
            const { url } = await telegramApi<{ url: string }>("/invoice", { method: "POST", body: { planId } });
            app.openInvoice(url, (status) => void finish(status, before));
        } catch (err) {
            toast.error(errorText(err));
            setBusy(null);
        }
    };

    return (
        <section className="mb-20" aria-label="خرید با Telegram Stars">
            {error && <p className="py-10 text-center text-sm text-red-300">{error}</p>}
            {!plans && !error && (
                <span className="mx-auto my-16 block h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-[#14c78b]" />
            )}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {plans?.map((plan) => (
                    <article key={plan.id} className="flex flex-col rounded-lg border border-white/[0.08] bg-[#11151c] p-5">
                        <h2 className="text-lg font-semibold">{plan.title}</h2>
                        <p className="mt-1 text-xs text-white/45">{fa(plan.days)} روز دسترسی کامل</p>
                        <p className="mb-5 mt-4 flex items-center gap-2 text-3xl font-bold tabular-nums">
                            <Star size={24} className="fill-[#f0c36d] text-[#f0c36d]" />
                            {fa(plan.stars)}
                            <span className="text-sm font-normal text-white/50">Stars</span>
                        </p>
                        {user || loading ? (
                            <button
                                type="button"
                                onClick={() => buy(plan.id)}
                                disabled={!!busy || loading}
                                className="mt-auto h-12 cursor-pointer rounded-md bg-[#14c78b] text-sm font-semibold text-[#0B0F14] disabled:cursor-wait disabled:opacity-60"
                            >
                                {busy === plan.id ? "لطفاً صبر کنید..." : "خرید با Stars"}
                            </button>
                        ) : (
                            <Link
                                href="/login"
                                className="mt-auto flex h-12 items-center justify-center rounded-md border border-white/15 text-sm font-semibold"
                            >
                                ورود برای خرید
                            </Link>
                        )}
                    </article>
                ))}
            </div>

            <p className="mt-6 text-center text-xs leading-7 text-white/45">
                پرداخت یک‌باره است و خودکار تمدید نمی‌شود. با خرید، حساب الان‌بین شما به این تلگرام وصل می‌شود و{" "}
                <Link href="/terms" className="text-[#14c78b] hover:underline">
                    قوانین و مقررات
                </Link>{" "}
                را می‌پذیرید. برای مشکل پرداخت، در ربات /paysupport را بفرستید.
            </p>
        </section>
    );
}
