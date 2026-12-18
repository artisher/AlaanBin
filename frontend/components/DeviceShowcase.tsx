import Image from "next/image";
import { Monitor, Smartphone, Tv } from "lucide-react";

/* Real screenshots of the site, in public/Images/devices */
const DEVICES = [
    { icon: Tv, label: "تلویزیون" },
    { icon: Monitor, label: "کامپیوتر" },
    { icon: Smartphone, label: "گوشی" },
];

export const DeviceShowcase = () => {
    return (
        <section className="relative overflow-hidden border-t border-white/[0.06] bg-[#0B0F14] px-5 py-16 md:py-24">
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-full"
                style={{ background: "radial-gradient(ellipse 50% 45% at 50% 50%, rgba(20,199,139,0.16), transparent 75%)" }}
            />

            <div className="relative mx-auto max-w-6xl">
                <div className="mb-10 text-center md:mb-14">
                    <h2 className="text-3xl font-bold text-white md:text-4xl">روی هر صفحه‌ای که دارید</h2>
                    <p className="mx-auto mt-4 max-w-2xl leading-8 text-gray-400">
                        فیلم، سریال و پخش زنده؛ با همان حساب، روی تلویزیون، کامپیوتر و گوشی.
                    </p>
                    <ul className="mt-6 flex flex-wrap justify-center gap-x-7 gap-y-3 text-sm text-white/70">
                        {DEVICES.map(({ icon: Icon, label }) => (
                            <li key={label} className="flex items-center gap-2">
                                <Icon size={18} className="text-[#14c78b]" aria-hidden />
                                {label}
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Sizes are percentages, so the group keeps its shape at every width */}
                <div dir="ltr" className="relative md:pb-[9%]">
                    {/* TV */}
                    <div className="mx-auto w-full md:w-[78%]">
                        <div className="overflow-hidden rounded-lg border-[5px] border-[#1c232d] bg-black shadow-[0_30px_80px_rgba(0,0,0,0.6)] ring-1 ring-white/15 md:rounded-xl md:border-[9px]">
                            <Image
                                src="/Images/devices/tv.webp"
                                width={1600}
                                height={900}
                                alt="صفحه اصلی الان‌بین روی تلویزیون"
                                unoptimized
                                className="block h-auto w-full"
                            />
                        </div>
                        <div aria-hidden className="mx-auto h-5 w-[12%] bg-gradient-to-b from-[#10151c] to-[#2a333f] md:h-9" />
                        <div aria-hidden className="mx-auto h-1.5 w-[34%] rounded-t-full bg-[#2f3946] md:h-2" />
                    </div>

                    {/* Phones: laptop and phone sit under the TV. From md up: they overlap its corners */}
                    <div className="relative z-10 -mt-5 flex items-end justify-between md:absolute md:inset-x-0 md:bottom-0 md:mt-0">
                        {/* Laptop */}
                        <div className="w-[66%] md:w-[43%]">
                            <div className="mx-[6%] overflow-hidden rounded-t-lg border-[4px] border-b-0 border-[#262f3a] bg-black shadow-[0_20px_60px_rgba(0,0,0,0.65)] ring-1 ring-white/15 md:rounded-t-xl md:border-[7px] md:border-b-0">
                                <Image
                                    src="/Images/devices/laptop.webp"
                                    width={1200}
                                    height={750}
                                    alt="صفحه فیلم‌های الان‌بین روی کامپیوتر"
                                    unoptimized
                                    className="block h-auto w-full"
                                />
                            </div>
                            <div aria-hidden className="relative h-2 rounded-b-xl bg-gradient-to-b from-[#58636f] to-[#2a333f] md:h-3.5">
                                <span className="absolute left-1/2 top-0 h-1/2 w-[16%] -translate-x-1/2 rounded-b-md bg-[#1c232d]" />
                            </div>
                        </div>

                        {/* Phone */}
                        <div className="w-[27%] overflow-hidden rounded-[1.1rem] border-[4px] border-[#262f3a] bg-black shadow-[0_20px_60px_rgba(0,0,0,0.65)] ring-1 ring-white/20 md:w-[17%] md:rounded-[2rem] md:border-[7px]">
                            <Image
                                src="/Images/devices/phone.webp"
                                width={600}
                                height={1298}
                                alt="صفحه پخش زنده الان‌بین روی گوشی"
                                unoptimized
                                className="block h-auto w-full"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};
