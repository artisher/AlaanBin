"use client";

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { Tv, Trophy, Globe, Music, Clapperboard, LayoutGrid, Server, Baby, ChevronDown, type LucideIcon } from "lucide-react";
import { useTvNavigation } from "../../components/useTvNavigation";
import { useAuth } from "../providers/AuthProvider";

type Channel = {
    id: string;
    category: string;
    /** extra categories the channel is also listed under */
    extra?: string[];
    title: string;
    description: string;
    icon?: string;
    comingSoon?: boolean;
};

const CHANNELS: Channel[] = [
    { id: "tv1", category: "iran", title: "شبکه ۱", description: "پخش زنده شبکه یک سیما", icon: "/logos/1.png" },
    { id: "tv1-backup", category: "backup", title: "شبکه ۱ (پشتیبان)", description: "پخش زنده شبکه یک سیما - سرور پشتیبان", icon: "/logos/1.png" },
    { id: "tv2", category: "iran", title: "شبکه ۲", description: "پخش زنده شبکه دو سیما", icon: "/logos/2.png" },
    { id: "tv2-backup", category: "backup", title: "شبکه ۲ (پشتیبان)", description: "پخش زنده شبکه دو سیما - سرور پشتیبان", icon: "/logos/2.png" },
    { id: "tv3", category: "iran", title: "شبکه ۳", description: "پخش زنده شبکه سه سیما", icon: "/logos/3.png" },
    { id: "tv3-backup", category: "backup", title: "شبکه ۳ (پشتیبان)", description: "پخش زنده شبکه سه سیما - سرور پشتیبان", icon: "/logos/3.png" },
    { id: "varzesh", category: "sports", extra: ["iran"], title: "شبکه ورزش", description: "پخش زنده شبکه ورزش", icon: "/logos/varzesh.png" },
    { id: "varzesh-backup", category: "backup", title: "شبکه ورزش (پشتیبان)", description: "پخش زنده شبکه ورزش - سرور پشتیبان", icon: "/logos/varzesh.png" },
    { id: "irinn", category: "iran", extra: ["news"], title: "شبکه خبر", description: "پخش زنده شبکه خبر", icon: "/logos/khabar.png" },
    { id: "irinn-backup", category: "backup", title: "شبکه خبر (پشتیبان)", description: "پخش زنده شبکه خبر - سرور پشتیبان", icon: "/logos/khabar.png" },
    { id: "fifa", category: "sports", title: "FIFA+", description: "پخش زنده شبکه FIFA" },
    { id: "euronews", category: "news", title: "Euronews", description: "پخش زنده شبکه یورونیوز" },
    { id: "persiana-music", category: "music", title: "Persiana Music", description: "پخش زنده شبکه پرشیانا موزیک" },
    { id: "redbull-tv", category: "sports", title: "Red Bull TV", description: "پخش زنده شبکه Red Bull TV" },
    { id: "fars", category: "iran", title: "استان فارس", description: "پخش زنده شبکه استانی فارس" },
    { id: "super-tennis", category: "sports", title: "سوپر تنیس", description: "پخش زنده شبکه سوپر تنیس" },
    { id: "gem", category: "entertainment", title: "GEM", description: "پخش زنده شبکه GEM" },
    { id: "bbc-persian", category: "news", title: "BBC فارسی", description: "پخش زنده بی‌بی‌سی فارسی" },
    { id: "project-leon", category: "news", title: "Project Leon", description: "پخش زنده Project Leon" },
    { id: "voa", category: "news", title: "صدای آمریکا", description: "پخش زنده صدای آمریکا فارسی" },
    { id: "iran-international", category: "news", title: "ایران اینترنشنال", description: "پخش زنده ایران اینترنشنال" },
    { id: "gem-sport", category: "sports", title: "GEM Sport", description: "پخش زنده شبکه GEM Sport" },
    { id: "persiana-sport", category: "sports", title: "Persiana Sport", description: "پخش زنده شبکه Persiana Sport" },
    { id: "persiana-sports2", category: "sports", title: "Persiana Sports 2", description: "پخش زنده شبکه Persiana Sports 2" },
    { id: "rjtv", category: "music", title: "RJ TV", description: "پخش زنده شبکه RJ TV" },
    { id: "pmc-music", category: "music", title: "PMC Music", description: "پخش زنده شبکه PMC Music" },
    { id: "avang", category: "music", title: "Avang", description: "پخش زنده شبکه Avang" },
    { id: "persiana-nostalgia", category: "music", title: "Persiana Nostalgia", description: "پخش زنده شبکه پرشیانا نوستالژی" },
    { id: "persiana-4kurd", category: "music", title: "Persiana 4Kurd", description: "پخش زنده شبکه پرشیانا 4Kurd" },
    { id: "persiana-junior", category: "kids", title: "Persiana Junior", description: "پخش زنده شبکه کودک پرشیانا جونیور" },
    { id: "persiana-family", category: "entertainment", title: "Persiana Family", description: "پخش زنده شبکه پرشیانا فمیلی" },
    { id: "persiana-comedy", category: "entertainment", title: "Persiana Comedy", description: "پخش زنده شبکه پرشیانا کمدی" },
    { id: "persiana-science", category: "entertainment", title: "Persiana Science", description: "پخش زنده شبکه پرشیانا ساینس" },
    { id: "nasim", category: "iran", extra: ["entertainment"], title: "شبکه نسیم", description: "پخش زنده شبکه نسیم", icon: "/logos/nasim.png" },
    { id: "nasim-backup", category: "backup", title: "شبکه نسیم (پشتیبان)", description: "پخش زنده شبکه نسیم - سرور پشتیبان", icon: "/logos/nasim.png" },
    { id: "ifilm", category: "iran", extra: ["entertainment"], title: "شبکه آی فیلم", description: "پخش زنده شبکه آی فیلم", icon: "/logos/ifilm.png" },
    { id: "ifilm-backup", category: "backup", title: "شبکه آی فیلم (پشتیبان)", description: "پخش زنده شبکه آی فیلم - سرور پشتیبان", icon: "/logos/ifilm.png" },
    { id: "namayesh", category: "iran", extra: ["entertainment"], title: "شبکه نمایش", description: "پخش زنده شبکه نمایش", icon: "/logos/namayesh.png" },
    { id: "namayesh-backup", category: "backup", title: "شبکه نمایش (پشتیبان)", description: "پخش زنده شبکه نمایش - سرور پشتیبان", icon: "/logos/namayesh.png" },
    { id: "pooya", category: "kids", extra: ["iran"], title: "شبکه پویا", description: "پخش زنده شبکه پویا", icon: "/logos/pooya1.png" },
    { id: "pooya-backup", category: "backup", title: "شبکه پویا (پشتیبان)", description: "پخش زنده شبکه پویا - سرور پشتیبان", icon: "/logos/pooya1.png" },
    { id: "tehran", category: "iran", title: "شبکه تهران", description: "پخش زنده شبکه تهران" },
    { id: "irinn2", category: "iran", extra: ["news"], title: "شبکه خبر ۲", description: "پخش زنده شبکه خبر ۲", icon: "/logos/khabar.png" },
    { id: "faratar", category: "iran", title: "شبکه فراتر", description: "پخش زنده شبکه فراتر" },
    { id: "salamat", category: "iran", title: "شبکه سلامت", description: "پخش زنده شبکه سلامت" },
    { id: "amouzesh", category: "iran", title: "شبکه آموزش", description: "پخش زنده شبکه آموزش" },
    { id: "ofogh", category: "iran", title: "شبکه افق", description: "پخش زنده شبکه افق" },
    { id: "omid", category: "iran", title: "شبکه امید", description: "پخش زنده شبکه امید" },
    { id: "azarbayjangharbi", category: "iran", title: "شبکه آذربایجان غربی", description: "پخش زنده شبکه آذربایجان غربی" },
    { id: "sahand", category: "iran", title: "شبکه سهند", description: "پخش زنده شبکه سهند" },
    { id: "alborz", category: "iran", title: "شبکه البرز", description: "پخش زنده شبکه البرز" },
    { id: "esfahan", category: "iran", title: "شبکه اصفهان", description: "پخش زنده شبکه اصفهان" },
    { id: "sabalan", category: "iran", title: "شبکه سبلان", description: "پخش زنده شبکه سبلان" },
    { id: "ilam", category: "iran", title: "شبکه ایلام", description: "پخش زنده شبکه ایلام" },
    { id: "bushehr", category: "iran", title: "شبکه بوشهر", description: "پخش زنده شبکه بوشهر" },
    { id: "jahanbin", category: "iran", title: "شبکه جهانبین", description: "پخش زنده شبکه جهانبین" },
    { id: "abadan", category: "iran", title: "شبکه آبادان", description: "پخش زنده شبکه آبادان" },
    { id: "khorasanrazavi", category: "iran", title: "شبکه خراسان رضوی", description: "پخش زنده شبکه خراسان رضوی" },
    { id: "atrak", category: "iran", title: "شبکه اترک", description: "پخش زنده شبکه اترک" },
    { id: "khalijefars", category: "iran", title: "شبکه خلیج فارس", description: "پخش زنده شبکه خلیج فارس" },
    { id: "khoozestan", category: "iran", title: "شبکه خوزستان", description: "پخش زنده شبکه خوزستان" },
    { id: "eshragh", category: "iran", title: "شبکه اشراق", description: "پخش زنده شبکه اشراق" },
    { id: "semnan", category: "iran", title: "شبکه سمنان", description: "پخش زنده شبکه سمنان" },
    { id: "hamoon", category: "iran", title: "شبکه هامون", description: "پخش زنده شبکه هامون" },
    { id: "qazvin", category: "iran", title: "شبکه قزوین", description: "پخش زنده شبکه قزوین" },
    { id: "noor", category: "iran", title: "شبکه نور", description: "پخش زنده شبکه نور" },
    { id: "aflak", category: "iran", title: "شبکه افلاک (لرستان)", description: "پخش زنده شبکه افلاک (لرستان)" },
    { id: "kerman", category: "iran", title: "شبکه کرمان", description: "پخش زنده شبکه کرمان" },
    { id: "zagros", category: "iran", title: "شبکه زاگرس", description: "پخش زنده شبکه زاگرس" },
    { id: "dena", category: "iran", title: "شبکه دنا", description: "پخش زنده شبکه دنا" },
    { id: "kish", category: "iran", title: "شبکه کیش", description: "پخش زنده شبکه کیش" },
    { id: "sabz", category: "iran", title: "شبکه سبز (گلستان)", description: "پخش زنده شبکه سبز (گلستان)" },
    { id: "baran", category: "iran", title: "شبکه باران", description: "پخش زنده شبکه باران" },
    { id: "kordestan", category: "iran", title: "شبکه کردستان", description: "پخش زنده شبکه کردستان" },
    { id: "taban", category: "iran", title: "شبکه تابان (یزد)", description: "پخش زنده شبکه تابان (یزد)" },
    { id: "tabarestan", category: "iran", title: "شبکه تبرستان", description: "پخش زنده شبکه تبرستان" },
    { id: "aftab", category: "iran", title: "شبکه آفتاب", description: "پخش زنده شبکه آفتاب" },
];

/* Muted accent per category — used only for small details */
const CATEGORIES: { id: string; label: string; icon: LucideIcon; accent: string }[] = [
    { id: "all", label: "همه", icon: LayoutGrid, accent: "#14c78b" },
    { id: "iran", label: "داخلی ایران", icon: Tv, accent: "#14c78b" },
    { id: "sports", label: "ورزشی", icon: Trophy, accent: "#e3a64a" },
    { id: "news", label: "خبری و بین‌المللی", icon: Globe, accent: "#5fa8e8" },
    { id: "music", label: "موسیقی", icon: Music, accent: "#a98bf5" },
    { id: "entertainment", label: "سرگرمی", icon: Clapperboard, accent: "#e879a6" },
    { id: "kids", label: "کودک", icon: Baby, accent: "#f2c94c" },
    { id: "backup", label: "سرورهای پشتیبان", icon: Server, accent: "#8b9bb0" },
];

const ACCENT: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.accent]));

/* Shown only to paying subscribers; hidden from visitors, expired users and free-trial users */
const SUBSCRIBER_ONLY = new Set(["rjtv", "pmc-music", "euronews", "fifa", "redbull-tv"]);

/* Main channels (without backups) — used for numbering and counts */
const MAIN_CHANNELS = CHANNELS.filter((c) => c.category !== "backup");
const mainIdOf = (id: string) => id.replace(/-backup$/, "");
const channelNumber = (id: string) => MAIN_CHANNELS.findIndex((c) => c.id === mainIdOf(id)) + 1;

const fa = (n: number) => n.toLocaleString("fa-IR");

/* Channels shown per section before the "more" button */
const COLLAPSED_COUNT = 10;

export default function LivePage() {
    useTvNavigation();
    const [active, setActive] = useState("all");
    const { user, loading } = useAuth();
    const isTrial = !loading && !!user?.hasActiveSubscription && !!user?.isTrial;
    const isSubscriber = !loading && !!user?.hasActiveSubscription && !user?.isTrial;

    const isHidden = (c: Channel) => !isSubscriber && SUBSCRIBER_ONLY.has(mainIdOf(c.id));
    const visibleChannels = useMemo(() => CHANNELS.filter((c) => !isHidden(c)), [isSubscriber]);
    const hiddenChannels = useMemo(() => CHANNELS.filter(isHidden), [isSubscriber]);

    const inCategory = (ch: Channel, cat: string) => ch.category === cat || !!ch.extra?.includes(cat);

    const counts = useMemo(() => {
        const map: Record<string, number> = {
            all: visibleChannels.filter((c) => c.category !== "backup").length,
        };
        for (const c of visibleChannels) for (const cat of [c.category, ...(c.extra ?? [])]) map[cat] = (map[cat] ?? 0) + 1;
        return map;
    }, [visibleChannels]);

    const liveCount = visibleChannels.filter((c) => c.category !== "backup" && !c.comingSoon).length;
    const hiddenMainCount = hiddenChannels.filter((c) => c.category !== "backup").length;

    const sections = CATEGORIES.filter((c) => c.id !== "all" && (active === "all" || c.id === active))
        .map((c) => ({
            ...c,
            channels: visibleChannels.filter((ch) => inCategory(ch, c.id)),
            hidden: hiddenChannels.filter((ch) => inCategory(ch, c.id)).length,
        }))
        .filter((s) => s.channels.length > 0 || s.hidden > 0);

    return (
        <main dir="rtl" className="relative min-h-screen overflow-hidden bg-[#0B0F14] text-white">
            {/* Background: CSS only, no images */}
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
                style={{ background: "radial-gradient(ellipse 55% 100% at 85% 0%, rgba(20,199,139,0.13), transparent 70%)" }}
            />

            <div className="relative mx-auto max-w-[1600px] px-5 py-10 sm:px-8 md:py-14 lg:px-14 tv:max-w-none tv:px-[5vw]">
                {/* Header */}
                <header className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-white/[0.06] pb-8">
                    <div>
                        <div className="mb-4 inline-flex items-center gap-2 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                            <span className="text-[11px] font-semibold tracking-[0.15em] text-white/60">LIVE TV</span>
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight md:text-4xl tv:text-5xl">پخش زنده</h1>
                        <p className="mt-2 text-sm text-white/45 md:text-base">شبکه‌های ایرانی و بین‌المللی، بدون وقفه.</p>
                    </div>

                    <div className="flex gap-8 text-right">
                        <div>
                            <div className="text-2xl font-bold tabular-nums tv:text-3xl">{fa(liveCount)}</div>
                            <div className="mt-0.5 text-xs text-white/40">شبکه فعال</div>
                        </div>
                        <div className="w-px bg-white/[0.08]" />
                        <div>
                            <div className="text-2xl font-bold tabular-nums tv:text-3xl">{fa(counts.backup ?? 0)}</div>
                            <div className="mt-0.5 text-xs text-white/40">سرور پشتیبان</div>
                        </div>
                    </div>
                </header>

                {/* Tabs */}
                <nav className="sticky top-0 z-20 -mx-5 mb-10 bg-[#0B0F14]/95 px-5 py-3 sm:-mx-8 sm:px-8 lg:-mx-14 lg:px-14">
                    <div className="no-scrollbar flex gap-2 overflow-x-auto">
                        {CATEGORIES.map((cat) => {
                            const isActive = active === cat.id;
                            const Icon = cat.icon;
                            return (
                                <button
                                    key={cat.id}
                                    data-tv-focus
                                    onClick={() => setActive(cat.id)}
                                    className={`tv-focus flex shrink-0 items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors duration-150 ${isActive
                                            ? "border-white bg-white text-[#0B0F14]"
                                            : "border-white/[0.08] bg-white/[0.02] text-white/65 hover:border-white/20 hover:text-white"
                                        }`}
                                >
                                    <Icon size={15} style={{ color: isActive ? undefined : cat.accent }} />
                                    {cat.label}
                                    <span className={`text-xs tabular-nums ${isActive ? "text-black/50" : "text-white/30"}`}>
                                        {fa(counts[cat.id] ?? 0)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </nav>

                {/* Sections */}
                <div className="space-y-12">
                    {sections.map((section) => {
                        const Icon = section.icon;
                        return (
                            <section key={section.id} style={{ contentVisibility: "auto", containIntrinsicSize: "500px" }}>
                                <div className="mb-4 flex items-center gap-3">
                                    <Icon size={18} style={{ color: section.accent }} />
                                    <h2 className="text-lg font-semibold md:text-xl tv:text-2xl">{section.label}</h2>
                                    <span className="text-xs tabular-nums text-white/30">{fa(section.channels.length)}</span>
                                    <span className="h-px flex-1 bg-gradient-to-l from-white/[0.08] to-transparent" />
                                </div>

                                {section.hidden > 0 && (
                                    <p className="-mt-2 mb-4 text-xs text-white/45">
                                        {isTrial
                                            ? `${fa(section.hidden)} شبکه دیگر در این دسته چون در دوره تست رایگان هستید نمایش داده نمی‌شود و بعد از خرید اشتراک فعال می‌شود.`
                                            : `${fa(section.hidden)} شبکه دیگر در این دسته بعد از فعال شدن اشتراک نمایش داده می‌شود.`}{" "}
                                        <Link href="/subscription" className="font-medium text-[#14c78b] hover:underline">
                                            خرید اشتراک
                                        </Link>
                                    </p>
                                )}

                                {section.id === "backup" && (
                                    <p className="-mt-2 mb-4 text-xs text-white/35">
                                        اگر پخش اصلی قطع بود یا کند بود، از این سرورها استفاده کنید.
                                    </p>
                                )}

                                <ChannelGrid channels={section.channels} label={section.label} />
                            </section>
                        );
                    })}
                </div>

                {!loading && !isSubscriber && hiddenMainCount > 0 && (
                    <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#14c78b]/25 bg-[#14c78b]/[0.06] p-5 md:p-6">
                        <div>
                            <h2 className="text-base font-semibold md:text-lg">
                                {isTrial ? "شما در دوره تست رایگان هستید" : "شبکه‌های بیشتر با اشتراک"}
                            </h2>
                            <p className="mt-1 text-sm text-white/55">
                                {isTrial
                                    ? `چون در دوره تست رایگان هستید، ${fa(hiddenMainCount)} شبکه در این صفحه نمایش داده نمی‌شود. بعد از خرید اشتراک به همه ${fa(MAIN_CHANNELS.length)} شبکه پخش زنده دسترسی دارید.`
                                    : `بعد از فعال شدن اشتراک، به همه ${fa(MAIN_CHANNELS.length)} شبکه پخش زنده دسترسی دارید؛ از جمله ${fa(hiddenMainCount)} شبکه که الان در این صفحه نمایش داده نمی‌شود.`}
                            </p>
                        </div>
                        <Link
                            href="/subscription"
                            data-tv-focus
                            className="tv-focus shrink-0 rounded-md bg-[#14c78b] px-5 py-2.5 text-sm font-semibold text-[#0B0F14]"
                        >
                            خرید اشتراک
                        </Link>
                    </div>
                )}
            </div>
        </main>
    );
}

/* First channels of a section; the rest slide open and closed with the button below the grid */
function ChannelGrid({ channels, label }: { channels: Channel[]; label: string }) {
    const [open, setOpen] = useState(false);
    const gridRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const openFrom = useRef<{ height: number; keyboard: boolean } | null>(null);
    const busy = useRef(false);
    const extra = channels.length - COLLAPSED_COUNT;

    /* Animates the grid height. With `pin`, the button stays where it is on screen while the list closes above it. */
    const slide = (from: number, to: number, pin: boolean, done: () => void) => {
        const grid = gridRef.current;
        if (!grid) return done();
        const root = document.documentElement;
        const pinnedTop = buttonRef.current?.getBoundingClientRect().top ?? 0;
        const keepPinned = () => {
            const top = buttonRef.current?.getBoundingClientRect().top;
            if (pin && top !== undefined) window.scrollBy({ top: top - pinnedTop, behavior: "instant" });
        };
        const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 320;
        const startedAt = performance.now();
        busy.current = true;
        grid.style.overflow = "hidden";
        grid.style.height = `${from}px`;
        // otherwise the browser scrolls along with the content that moves below the grid
        root.style.setProperty("overflow-anchor", "none");

        const step = (now: number) => {
            const t = duration ? Math.min(1, Math.max(0, (now - startedAt) / duration)) : 1;
            if (t < 1) {
                grid.style.height = `${from + (to - from) * (1 - (1 - t) ** 3)}px`;
                keepPinned();
                requestAnimationFrame(step);
                return;
            }
            done();
            grid.style.height = "";
            grid.style.overflow = "";
            keepPinned();
            root.style.removeProperty("overflow-anchor");
            busy.current = false;
        };
        requestAnimationFrame(step);
    };

    useLayoutEffect(() => {
        const start = openFrom.current;
        const grid = gridRef.current;
        if (!open || !start || !grid) return;
        openFrom.current = null;
        slide(start.height, grid.offsetHeight, false, () => {});
        // remote / keyboard: continue from the first new channel
        if (start.keyboard) (grid.children[COLLAPSED_COUNT] as HTMLElement | undefined)?.focus({ preventScroll: true });
    }, [open]);

    const toggle = (e: MouseEvent) => {
        const grid = gridRef.current;
        if (!grid || busy.current) return;
        if (!open) {
            openFrom.current = { height: grid.offsetHeight, keyboard: e.detail === 0 };
            setOpen(true);
            return;
        }
        const last = grid.children[COLLAPSED_COUNT - 1].getBoundingClientRect();
        slide(grid.offsetHeight, last.bottom - grid.getBoundingClientRect().top, true, () => flushSync(() => setOpen(false)));
    };

    return (
        <>
            <div ref={gridRef} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 tv:gap-5">
                {channels.map((ch, i) => (
                    <ChannelCard key={ch.id} channel={ch} number={channelNumber(ch.id)} hidden={!open && i >= COLLAPSED_COUNT} />
                ))}
            </div>
            {extra > 0 && (
                <button
                    ref={buttonRef}
                    type="button"
                    data-tv-focus
                    aria-expanded={open}
                    aria-label={open ? `بستن فهرست ${label}` : `نمایش ${fa(extra)} شبکه بیشتر در ${label}`}
                    onClick={toggle}
                    className="tv-focus mx-auto mt-5 flex items-center gap-2 rounded-md border border-white/[0.08] bg-white/[0.02] px-5 py-2.5 text-sm font-medium text-white/65 transition-colors duration-150 hover:border-white/20 hover:text-white tv:text-lg"
                >
                    {open ? "بستن" : "بیشتر"}
                    {!open && <span className="text-xs tabular-nums text-white/40">{fa(extra)} شبکه دیگر</span>}
                    <ChevronDown size={16} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
                </button>
            )}
        </>
    );
}

function ChannelCard({ channel, number, hidden = false }: { channel: Channel; number: number; hidden?: boolean }) {
    const accent = ACCENT[channel.category] ?? "#14c78b";
    const isBackup = channel.category === "backup";
    const href = channel.comingSoon ? `/live/${channel.id}?comingSoon=true` : `/live/${channel.id}`;

    return (
        <Link
            href={href}
            data-tv-focus
            style={
                {
                    "--accent-soft": `${accent}66`,
                    background: `linear-gradient(180deg, ${accent}0d 0%, transparent 55%), #11151c`,
                } as CSSProperties
            }
            className={`tv-focus group relative ${hidden ? "hidden" : "flex"} flex-col overflow-hidden rounded-lg border border-white/[0.07] p-4 transition-[transform,border-color] duration-200 will-change-transform hover:-translate-y-0.5 hover:border-[var(--accent-soft)] focus-visible:-translate-y-0.5 focus-visible:border-[var(--accent-soft)] md:p-5 ${channel.comingSoon ? "opacity-55" : ""
                }`}
        >
            {/* Accent line */}
            <span
                aria-hidden
                className="absolute inset-x-0 top-0 h-[2px] opacity-50 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                style={{ background: accent }}
            />

            <div className="flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.04] tv:h-14 tv:w-14">
                    {channel.icon ? (
                        <img
                            src={channel.icon}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-9 w-9 object-contain tv:h-11 tv:w-11"
                        />
                    ) : (
                        <span className="text-sm font-bold text-white/85" dir="ltr">
                            {channel.title.replace(/[^A-Za-z0-9+]/g, "").slice(0, 3) || channel.title.slice(0, 2)}
                        </span>
                    )}
                </div>

                <span className="font-mono text-[11px] tabular-nums text-white/25" dir="ltr">
                    CH {String(number).padStart(2, "0")}
                    {isBackup && <span className="text-white/40"> · B</span>}
                </span>
            </div>

            <h3 className="mt-5 truncate text-base font-semibold md:text-lg tv:text-xl">{channel.title}</h3>
            <p className="mt-1 truncate text-xs text-white/40 md:text-sm">{channel.description}</p>

            <div className="mt-4 flex items-center justify-between border-t border-white/[0.05] pt-3">
                {channel.comingSoon ? (
                    <span className="text-[11px] font-medium text-white/50">به‌زودی</span>
                ) : (
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-white/60">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                        {isBackup ? "BACKUP" : "LIVE"}
                    </span>
                )}

                {!channel.comingSoon && (
                    <span
                        className="translate-x-1 text-xs font-medium opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                        style={{ color: accent }}
                    >
                        ← تماشا
                    </span>
                )}
            </div>
        </Link>
    );
}