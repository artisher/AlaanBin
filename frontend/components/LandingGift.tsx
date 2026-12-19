import Link from "next/link";
import { ArrowLeft, Gift } from "lucide-react";

export const LandingGift = () => {
    return (
        <section className="bg-[#0B0F14] px-5 py-10 md:py-14">
            <div className="mx-auto flex max-w-5xl flex-col items-start gap-6 rounded-lg border border-white/[0.08] bg-[#11151c] p-6 md:p-10">
                <div className="flex items-start gap-4 md:gap-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#14c78b]/10 text-[#14c78b]">
                        <Gift size={24} aria-hidden />
                    </span>
                    <div>
                        <h2 className="text-2xl font-bold text-white md:text-3xl">برای پدر و مادرت، بدون دردسر</h2>
                        <p className="mt-3 leading-8 text-gray-400 md:text-lg">
                            یک بار روی تلویزیونشان باز کن، بعدش خودشان راحت تماشا می‌کنند.
                        </p>
                    </div>
                </div>
                <Link
                    href="/subscription"
                    data-tv-focus
                    data-umami-event="landing-gift-click"
                    className="tv-focus inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-white/20 px-6 md:ms-[68px] py-3.5 font-bold text-white transition-colors duration-200 hover:border-white/40 hover:bg-white/[0.05] sm:w-auto"
                >
                    دیدن اشتراک‌ها
                    <ArrowLeft size={18} aria-hidden />
                </Link>
            </div>
        </section>
    );
};
