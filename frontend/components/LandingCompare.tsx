import { Check, X } from "lucide-react";

const WITHOUT = ["چند سایت و اپ مختلف", "عضویت در چند کانال تلگرام", "لینک خراب", "دردسر پخش روی تلویزیون"];
const WITH = ["یک سایت", "یک جستجو", "بدون تبلیغ", "موبایل، کامپیوتر و تلویزیون"];

export const LandingCompare = () => {
    return (
        <section className="bg-[#0B0F14] px-5 py-14 md:py-20">
            <div className="mx-auto max-w-5xl">
                <h2 className="text-center text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                    به‌جای گشتن، تماشا کن
                </h2>

                <div className="mt-8 grid gap-4 md:mt-12 md:grid-cols-2 md:gap-5">
                    <div className="rounded-lg border border-white/[0.08] bg-white/[0.02] p-6 md:p-8">
                        <h3 className="text-lg font-bold text-white/60 md:text-xl">بدون الان‌بین</h3>
                        <ul className="mt-5 space-y-4">
                            {WITHOUT.map((text) => (
                                <li key={text} className="flex items-center gap-3 text-white/60 md:text-lg">
                                    <X size={20} className="shrink-0 text-white/35" aria-hidden />
                                    {text}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="rounded-lg border border-[#14c78b]/40 bg-[#11151c] p-6 md:p-8">
                        <h3 className="text-lg font-bold text-white md:text-xl">با الان‌بین</h3>
                        <ul className="mt-5 space-y-4">
                            {WITH.map((text) => (
                                <li key={text} className="flex items-center gap-3 font-medium text-white md:text-lg">
                                    <Check size={20} className="shrink-0 text-[#14c78b]" aria-hidden />
                                    {text}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
};
