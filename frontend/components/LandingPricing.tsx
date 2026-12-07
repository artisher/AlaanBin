import Link from "next/link";
import { ArrowLeft, Ban, CalendarCheck, Gift, MonitorSmartphone, Sparkles } from "lucide-react";

import {
    MONTHLY_PRICE,
    TRIAL_DAYS,
    discountPercent,
    durationLabel,
    fa,
    perMonth,
    plans,
    saving,
} from "@/lib/plans";

const perks = [
    { icon: Ban, text: "بدون تبلیغات" },
    { icon: Sparkles, text: "کیفیت Full HD" },
    { icon: MonitorSmartphone, text: "موبایل، کامپیوتر و تلویزیون" },
    { icon: CalendarCheck, text: "بدون تمدید خودکار" },
];

export function LandingPricing() {
    return (
        <section id="pricing" className="relative overflow-hidden py-16 md:py-24">
            {/* Background */}
            <div aria-hidden className="pointer-events-none absolute inset-0">
                <div className="absolute left-1/2 top-1/2 h-[460px] w-[820px] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#14c78b]/[0.07] blur-[120px]" />
                <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0B0F14] to-transparent" />
            </div>

            <div className="relative mx-auto max-w-6xl px-5">
                {/* Heading */}
                <div className="mx-auto mb-12 max-w-3xl text-center md:mb-16">
                    <div className="mx-auto mb-5 flex w-fit items-center gap-3 rounded-full border border-[#14c78b]/20 bg-[#14c78b]/5 px-4 py-2">
                        <span className="h-2 w-2 rounded-full bg-[#14c78b] shadow-[0_0_10px_#14c78b]" />
                        <span className="text-sm font-medium text-[#14c78b]">اشتراک الان‌بین</span>
                    </div>

                    <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
                        پلن مناسب خودت را انتخاب کن
                    </h2>

                    <div className="mx-auto mt-5 h-1 w-20 rounded-full bg-[#14c78b] shadow-[0_0_15px_rgba(20,199,139,.5)]" />

                    <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-gray-400 md:text-lg">
                        فیلم، سریال و پخش زنده در همه‌ی پلن‌ها هست؛ هرچه طولانی‌تر، ارزان‌تر.
                    </p>
                </div>

                {/* Plans */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-7 pt-3 lg:grid-cols-4 lg:gap-5">
                    {plans.map((plan) => {
                        const off = discountPercent(plan);
                        const saved = saving(plan);
                        const best = !plan.popular && !!plan.badge;

                        const frame = plan.popular
                            ? "bg-gradient-to-b from-[#14c78b] via-[#14c78b]/45 to-[#14c78b]/10 shadow-[0_24px_70px_-24px_rgba(20,199,139,0.6)] lg:-translate-y-3 lg:hover:-translate-y-4"
                            : best
                              ? "bg-gradient-to-b from-[#e3a64a]/80 via-[#e3a64a]/20 to-white/[0.04]"
                              : "bg-gradient-to-b from-white/[0.16] to-white/[0.03]";

                        return (
                            <Link
                                key={plan.id}
                                href="/subscription"
                                data-umami-event="landing-plan-click"
                                data-umami-event-plan={plan.id}
                                className={`group relative rounded-2xl p-px transition-transform duration-300 hover:-translate-y-1.5 ${frame}`}
                            >
                                {plan.badge && (
                                    <span
                                        className={`absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold shadow-lg ${
                                            plan.popular ? "bg-[#14c78b] text-[#0B0F14]" : "bg-[#e3a64a] text-[#0B0F14]"
                                        }`}
                                    >
                                        {plan.badge}
                                    </span>
                                )}

                                <div
                                    className={`flex h-full flex-col rounded-[15px] px-4 pb-4 pt-7 sm:px-6 sm:pb-6 sm:pt-8 ${
                                        plan.popular ? "bg-[#0c1814]" : "bg-[#0f1419]"
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-base font-bold text-white sm:text-lg">{durationLabel(plan)}</span>
                                        {off > 0 && (
                                            <span className="rounded-full bg-[#14c78b]/15 px-2 py-0.5 text-[11px] font-bold text-[#14c78b]">
                                                {fa(off)}٪ تخفیف
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1 text-xs text-white/45">{plan.tagline}</p>

                                    <div className="mt-6 flex items-baseline gap-1.5">
                                        <span className="text-4xl font-black tabular-nums tracking-tight text-white sm:text-5xl">
                                            {fa(plan.price)}
                                        </span>
                                        <span className="text-sm font-medium text-white/55">یورو</span>
                                    </div>
                                    <div className="mt-1 h-5 text-xs text-white/35">
                                        {saved > 0 && (
                                            <span className="line-through decoration-white/40">
                                                {fa(MONTHLY_PRICE * plan.months)} یورو
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-4 rounded-lg bg-white/[0.04] px-2 py-2 text-center text-xs text-white/60">
                                        ماهی <span className="font-bold text-white">{fa(perMonth(plan), 2)}</span> یورو
                                    </div>

                                    <span
                                        className={`mt-4 flex h-10 items-center justify-center rounded-xl text-sm font-bold transition-colors duration-200 sm:h-11 ${
                                            plan.popular
                                                ? "bg-[#14c78b] text-[#0B0F14] group-hover:bg-[#19d898]"
                                                : "border border-white/[0.12] text-white group-hover:border-white/30 group-hover:bg-white/[0.05]"
                                        }`}
                                    >
                                        انتخاب پلن
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>

                {/* Included in every plan */}
                <ul className="mt-12 flex flex-wrap justify-center gap-2.5">
                    {perks.map(({ icon: Icon, text }) => (
                        <li
                            key={text}
                            className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm text-white/70"
                        >
                            <Icon size={15} className="text-[#14c78b]" />
                            {text}
                        </li>
                    ))}
                </ul>

                {/* Free trial */}
                <div className="mt-8 flex flex-col items-center justify-center gap-2 text-center text-sm text-white/55 sm:flex-row sm:gap-3">
                    <span className="flex items-center gap-2">
                        <Gift size={16} className="text-[#14c78b]" />
                        اول {fa(TRIAL_DAYS)} روز رایگان امتحان کنید؛ بدون کارت بانکی.
                    </span>
                    <Link
                        href="/register"
                        data-umami-event="trial-cta"
                        data-umami-event-from="landing-pricing"
                        className="group inline-flex items-center gap-1.5 font-bold text-[#14c78b] hover:text-[#19d898]"
                    >
                        شروع رایگان
                        <ArrowLeft size={16} className="transition-transform duration-200 group-hover:-translate-x-1" />
                    </Link>
                </div>
            </div>
        </section>
    );
}
