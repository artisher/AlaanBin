import { CtaBtns } from "./CtaBtns";
import { TRIAL_LABEL } from "@/lib/plans";

export const Cta = () => {
    
    return (
        <section className="relative overflow-hidden border-y border-white/10">

            {/* Background */}
            <div className="absolute inset-0 bg-[url('/Images/CtaImg.png')] bg-cover bg-center opacity-25" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F14]/95 via-[#0B0F14]/80 to-[#0B0F14]/95" />

            {/* Glow */}
            <div
                className="absolute inset-0"
                style={{ background: "radial-gradient(ellipse 40% 70% at 50% 50%, rgba(20,199,139,0.14), transparent 75%)" }}
            />

            <div className="relative mx-auto flex max-w-5xl flex-col items-center px-5 py-14 text-center md:py-20">

                <h2 className="max-w-3xl text-3xl font-extrabold leading-snug text-white sm:text-4xl sm:leading-relaxed md:text-5xl">
                    امشب
                    <span className="text-[#14c78b]"> بدون گشتن </span>
                    تماشا کن
                </h2>

                <p className="mt-5 max-w-2xl text-base leading-8 text-gray-400 md:mt-6 md:text-lg">
                    ثبت‌نام کن و {TRIAL_LABEL} رایگان ببین؛ بدون کارت بانکی، بدون تمدید خودکار.
                    <span className="tg-hide"> بعد از آن از ماهی ۳٫۷۵ یورو.</span>
                </p>

                <div className="mt-8 md:mt-10">
                    <CtaBtns />
                </div>

            </div>

        </section>
    );
};