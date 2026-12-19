import { Clapperboard, Gauge, Tv } from "lucide-react";

const features = [
    {
        icon: Clapperboard,
        title: "فیلم و سریال ایرانی",
        description: "همه در یک آرشیو مرتب، که به‌مرور کارهای تازه به آن اضافه می‌شود.",
    },
    {
        icon: Gauge,
        title: "پخش روان در اروپا",
        description: "سایت روی سرور اروپا است تا پخش سریع‌تر شروع شود.",
    },
    {
        icon: Tv,
        title: "پخش زنده",
        description: "شبکه‌های فارسی را در همان سایت، کنار فیلم و سریال ببین.",
    },
];

export const WhyAlanbin = () => {
    return (
        <section className="border-t border-white/[0.06] bg-[#0B0F14] px-5 py-14 md:py-20">
            <div className="mx-auto max-w-5xl">
                <h2 className="text-center text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                    چرا الان‌بین؟
                </h2>

                <div className="mt-8 grid gap-4 md:mt-12 md:grid-cols-3 md:gap-5">
                    {features.map(({ icon: Icon, title, description }) => (
                        <div
                            key={title}
                            className="flex items-start gap-4 rounded-lg border border-white/[0.08] bg-[#11151c] p-6 md:block md:text-center"
                        >
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#14c78b]/10 text-[#14c78b] md:mx-auto md:mb-5">
                                <Icon size={24} aria-hidden />
                            </span>
                            <div>
                                <h3 className="text-lg font-bold text-white">{title}</h3>
                                <p className="mt-2 text-sm leading-7 text-gray-400 md:text-base md:leading-8">{description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};
