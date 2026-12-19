import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Check, Crown, Gift, MessageCircle, Smartphone, Tv } from "lucide-react";
import TvNav from "@/components/TvNav";
import StarsPlans from "@/components/StarsPlans";
import {
    WHATSAPP_DISPLAY,
    TRIAL_LABEL,
    TRIAL_CTA,
    plans,
    fa,
    perMonth,
    saving,
    discountPercent,
    waLink,
    planWhatsAppText,
} from "@/lib/plans";

export const metadata: Metadata = {
    title: "خرید اشتراک",
    description: "خرید اشتراک الان‌بین برای دسترسی کامل به فیلم‌ها و سریال‌ها.",
    alternates: { canonical: "/subscription" },
};

const features = ["دسترسی کامل به آرشیو", "پخش زنده شبکه‌ها", "کیفیت Full HD", "بدون تبلیغات", "پشتیبانی واتساپ"];

const steps = [
    { title: "انتخاب پلن", text: "پلن موردنظر را انتخاب کنید و روی «خرید این اشتراک» بزنید." },
    { title: "پیام در واتساپ", text: "در واتساپ پیام دهید تا اطلاعات پرداخت برای شما ارسال شود." },
    { title: "فعال‌سازی", text: "بعد از تأیید پرداخت، اشتراک شما در کوتاه‌ترین زمان فعال می‌شود." },
];

export default async function SubscriptionPage() {
    const loggedIn = !!(await cookies()).get("token")?.value;

    return (
        <main dir="rtl" className="relative min-h-screen overflow-hidden bg-[#0B0F14] text-white">
            <TvNav />

            {/* Background: CSS only */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-[560px]"
                style={{
                    backgroundImage: "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
                    backgroundSize: "22px 22px",
                    maskImage: "linear-gradient(to bottom, #000 0%, transparent 100%)",
                    WebkitMaskImage: "linear-gradient(to bottom, #000 0%, transparent 100%)",
                }}
            />
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-[520px]"
                style={{ background: "radial-gradient(ellipse 50% 100% at 50% 0%, rgba(20,199,139,0.14), transparent 70%)" }}
            />

            <div className="relative mx-auto max-w-6xl px-5 sm:px-8 tv:max-w-[1500px]">
                {/* ---------- Header ---------- */}
                <header className="pb-12 pt-14 text-center md:pt-20">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                        <Crown size={13} className="text-[#14c78b]" />
                        <span className="text-[11px] font-semibold tracking-[0.15em] text-white/60">SUBSCRIPTION</span>
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight md:text-5xl tv:text-6xl">خرید اشتراک</h1>
                    <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white/50 md:text-base md:leading-8">
                        با خرید اشتراک، بدون تبلیغات و بدون محدودیت به تمام آرشیو فیلم‌ها و سریال‌های ایرانی دسترسی خواهید
                        داشت.
                    </p>
                </header>

                {/* ---------- Free trial (visitors without an account) ---------- */}
                {!loggedIn && (
                    <div className="mb-10 flex flex-col items-center justify-between gap-4 rounded-lg border border-[#14c78b]/30 bg-[#14c78b]/[0.06] p-5 text-center sm:flex-row sm:text-right">
                        <div className="flex items-center gap-3">
                            <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#14c78b]/15 sm:flex">
                                <Gift size={20} className="text-[#14c78b]" />
                            </span>
                            <div>
                                <p className="font-semibold">اول رایگان امتحان کنید</p>
                                <p className="mt-1 text-sm text-white/55">
                                    با ثبت‌نام، {TRIAL_LABEL} اشتراک کامل رایگان فعال می‌شود؛ بدون کارت بانکی و بدون پرداخت.
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/register"
                            data-tv-focus
                            data-umami-event="trial-cta"
                            data-umami-event-from="subscription"
                            className="tv-focus inline-flex h-11 shrink-0 items-center justify-center rounded-md bg-[#14c78b] px-6 text-sm font-bold text-[#0B0F14] transition-transform duration-200 hover:scale-[1.03]"
                        >
                            {TRIAL_CTA}
                        </Link>
                    </div>
                )}

                {/* ---------- Inside Telegram: Stars only ---------- */}
                <StarsPlans />

                {/* ---------- Plans ---------- */}
                <section className="tg-hide grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
                    {plans.map((plan) => {
                        const monthly = perMonth(plan);
                        const saved = saving(plan);

                        return (
                            <article
                                key={plan.id}
                                className={`relative flex flex-col overflow-hidden rounded-lg border p-6 transition-[transform,border-color] duration-200 hover:-translate-y-1 ${
                                    plan.popular
                                        ? "border-[#14c78b]/50 bg-[#14c78b]/[0.05] lg:-my-3 lg:py-9"
                                        : "border-white/[0.08] bg-[#11151c] hover:border-white/20"
                                }`}
                            >
                                <span
                                    aria-hidden
                                    className={`absolute inset-x-0 top-0 h-[2px] bg-[#14c78b] ${plan.popular ? "opacity-100" : "opacity-30"}`}
                                />

                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-semibold">{plan.title}</h2>
                                    {plan.badge ? (
                                        <span
                                            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                                plan.popular
                                                    ? "bg-[#14c78b] text-[#0B0F14]"
                                                    : "border border-[#e3a64a]/40 bg-[#e3a64a]/15 text-[#f0c36d]"
                                            }`}
                                        >
                                            {plan.badge}
                                        </span>
                                    ) : (
                                        <span className="font-mono text-[11px] tracking-wider text-white/25" dir="ltr">
                                            {plan.months}M
                                        </span>
                                    )}
                                </div>

                                {/* Price */}
                                <div className="mt-6 flex items-end gap-2">
                                    <span className="text-5xl font-bold tabular-nums tracking-tight tv:text-6xl">{fa(plan.price)}</span>
                                    <span className="mb-1.5 text-lg text-white/60">یورو</span>
                                </div>

                                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                    <span className="text-white/40">ماهی {fa(monthly, 2)} یورو</span>
                                    {saved > 0 && (
                                        <span className="rounded-md border border-[#14c78b]/30 bg-[#14c78b]/10 px-1.5 py-0.5 text-[#14c78b]">
                                            {fa(discountPercent(plan))}٪ تخفیف · {fa(saved)} یورو صرفه‌جویی
                                        </span>
                                    )}
                                </div>

                                <p className="mt-5 text-sm leading-7 text-white/50">{plan.desc}</p>

                                <ul className="my-7 space-y-3 border-t border-white/[0.06] pt-6">
                                    {features.map((f) => (
                                        <li key={f} className="flex items-center gap-3 text-sm text-white/80">
                                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#14c78b]/15">
                                                <Check size={13} className="text-[#14c78b]" strokeWidth={3} />
                                            </span>
                                            {f}
                                        </li>
                                    ))}
                                </ul>

                                <a
                                    href={waLink(planWhatsAppText(plan))}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    data-tv-focus
                                    data-umami-event="buy-click"
                                    data-umami-event-plan={plan.id}
                                    className={`tv-focus mt-auto flex h-12 items-center justify-center gap-2.5 rounded-md text-sm font-semibold transition-[transform,background-color,border-color] duration-200 hover:scale-[1.02] ${
                                        plan.popular
                                            ? "bg-[#14c78b] text-[#0B0F14]"
                                            : "border border-white/15 text-white hover:border-white/30 hover:bg-white/[0.04]"
                                    }`}
                                >
                                    <MessageCircle size={18} />
                                    خرید این اشتراک
                                </a>
                            </article>
                        );
                    })}
                </section>

                {/* ---------- How to buy ---------- */}
                <section className="tg-hide mt-20">
                    <div className="mb-6 flex items-center gap-3">
                        <h2 className="text-lg font-semibold md:text-xl">نحوه خرید اشتراک</h2>
                        <span className="h-px flex-1 bg-gradient-to-l from-white/[0.08] to-transparent" />
                    </div>

                    <ol className="grid gap-3 md:grid-cols-3">
                        {steps.map((step, i) => (
                            <li key={step.title} className="relative rounded-lg border border-white/[0.07] bg-[#11151c] p-5">
                                <span className="font-mono text-2xl font-bold text-[#14c78b]/80" dir="ltr">
                                    {String(i + 1).padStart(2, "0")}
                                </span>
                                <h3 className="mt-3 font-semibold">{step.title}</h3>
                                <p className="mt-1.5 text-sm leading-7 text-white/50">{step.text}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                {/* ---------- WhatsApp / TV users ---------- */}
                <section className="tg-hide mb-20 mt-12 overflow-hidden rounded-lg border border-white/[0.08] bg-[#11151c]">
                    <div className="grid md:grid-cols-[1.2fr_1fr]">
                        <div className="p-6 sm:p-8">
                            <div className="mb-4 flex items-center gap-2 text-white/50">
                                <Tv size={16} />
                                <span className="text-xs">روی تلویزیون یا کامپیوتر هستید؟</span>
                            </div>
                            <h2 className="text-xl font-semibold md:text-2xl">خرید از طریق واتساپ</h2>
                            <p className="mt-3 max-w-md text-sm leading-7 text-white/50">
                                اگر امکان باز کردن واتساپ را ندارید، شماره زیر را در تلفن همراه خود ذخیره کنید و پیام دهید.
                            </p>

                            <a
                                href={waLink("سلام، برای خرید اشتراک الان‌بین پیام می‌دهم.")}
                                target="_blank"
                                rel="noopener noreferrer"
                                data-tv-focus
                                data-umami-event="whatsapp-click"
                                className="tv-focus mt-6 inline-flex h-12 items-center gap-2.5 rounded-md bg-[#14c78b] px-6 text-sm font-semibold text-[#0B0F14] transition-transform duration-200 hover:scale-[1.02]"
                            >
                                <MessageCircle size={18} />
                                باز کردن واتساپ
                            </a>
                        </div>

                        <div className="flex flex-col items-center justify-center gap-3 border-t border-white/[0.06] bg-white/[0.015] p-8 md:border-r md:border-t-0">
                            <Smartphone size={22} className="text-white/30" />
                            <span
                                dir="ltr"
                                className="select-all text-2xl font-bold tabular-nums tracking-wider text-[#14c78b] sm:text-3xl tv:text-4xl"
                            >
                                {WHATSAPP_DISPLAY}
                            </span>
                            <span className="text-xs text-white/35">پشتیبانی و فروش در واتساپ</span>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}