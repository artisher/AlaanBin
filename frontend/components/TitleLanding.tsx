// Public page for one movie or series: what Google and logged-out visitors see.
// Shows the title's info and a sign-up / subscribe button; the video itself stays for subscribers only.
import Link from "next/link";
import { ChevronRight, Clock, Film, Gift, Lock, Star, Tv } from "lucide-react";

import { TRIAL_CTA, TRIAL_LABEL } from "@/lib/plans";
import { absUrl, type PublicEpisode, type PublicTitle } from "@/lib/seo";

const fa = (n: number) => n.toLocaleString("fa-IR");

const cleanTitle = (ep: PublicEpisode) =>
    ep.title && !ep.title.trim().match(/^(قسمت|episode)\s*\d+$/i) ? ep.title : "";

type Props = {
    kind: "movie" | "series";
    item: PublicTitle;
    episodes?: PublicEpisode[];
    /** why the video isn't shown: missing = logged out */
    reason?: string;
};

export default function TitleLanding({ kind, item, episodes = [], reason }: Props) {
    const isMovie = kind === "movie";
    const what = isMovie ? "فیلم" : "سریال";
    const poster = absUrl(item.poster);
    const backdrop = absUrl(item.heroImage) || poster;
    const needsSub = reason === "SUBSCRIPTION_REQUIRED";
    const failed = !!reason && !needsSub && !["AUTH_REQUIRED", "SESSION_EXPIRED", "INVALID_TOKEN", "ACCOUNT_DELETED"].includes(reason);

    const seasons = new Map<number, PublicEpisode[]>();
    for (const ep of episodes) {
        const s = ep.seasonNumber || 1;
        seasons.set(s, [...(seasons.get(s) ?? []), ep]);
    }

    return (
        <main dir="rtl" className="relative min-h-screen overflow-hidden bg-[#0B0F14] text-white">
            {backdrop && (
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden">
                    <img src={backdrop} alt="" className="h-full w-full scale-110 object-cover opacity-25 blur-2xl" />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#0B0F14]/40 via-[#0B0F14]/80 to-[#0B0F14]" />
                </div>
            )}

            <div className="relative mx-auto max-w-6xl px-5 py-8 sm:px-8 md:py-12">
                <nav aria-label="مسیر" className="mb-8 flex items-center gap-1.5 text-sm text-white/45">
                    <Link href="/" className="hover:text-white">الان‌بین</Link>
                    <ChevronRight size={14} className="rotate-180" />
                    <Link href={isMovie ? "/movies" : "/series"} className="hover:text-white">
                        {isMovie ? "فیلم‌ها" : "سریال‌ها"}
                    </Link>
                </nav>

                <section className="flex flex-col gap-7 sm:flex-row sm:items-start">
                    {poster && (
                        <div className="mx-auto w-44 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-[#11151c] shadow-2xl sm:mx-0 md:w-56">
                            <img src={poster} alt={`پوستر ${what} ${item.title}`} className="aspect-[2/3] w-full object-cover" />
                        </div>
                    )}

                    <div className="min-w-0 flex-1">
                        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-semibold text-white/70">
                                {isMovie ? <Film size={12} className="text-[#14c78b]" /> : <Tv size={12} className="text-[#14c78b]" />}
                                {what}
                            </span>
                            {item.year ? <span className="rounded-md border border-white/[0.08] px-2.5 py-1 text-white/60">{item.year}</span> : null}
                            {typeof item.rating === "number" && item.rating > 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] px-2.5 py-1 text-white/80">
                                    <Star size={12} className="fill-[#14c78b] text-[#14c78b]" />
                                    {item.rating}
                                </span>
                            ) : null}
                            {isMovie && item.duration ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] px-2.5 py-1 text-white/60">
                                    <Clock size={12} />
                                    {fa(item.duration)} دقیقه
                                </span>
                            ) : null}
                            {!isMovie && episodes.length > 0 ? (
                                <span className="rounded-md border border-white/[0.08] px-2.5 py-1 text-white/60">
                                    {seasons.size > 1 ? `${fa(seasons.size)} فصل · ` : ""}
                                    {fa(episodes.length)} قسمت
                                </span>
                            ) : null}
                        </div>

                        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                            {what} {item.title}
                        </h1>
                        {item.genre?.length ? <p className="mt-2 text-sm text-white/50">{item.genre.join(" · ")}</p> : null}
                        {item.product ? <p className="mt-1 text-sm text-white/40">محصول {item.product}</p> : null}

                        {item.description && (
                            <p className="mt-5 max-w-3xl text-sm leading-8 text-white/70 sm:text-base">{item.description}</p>
                        )}

                        {/* Watch box */}
                        <div className="mt-7 max-w-xl rounded-xl border border-[#14c78b]/25 bg-[#14c78b]/[0.06] p-5">
                            {failed ? (
                                <>
                                    <p className="font-semibold">مشکلی در پخش {what} پیش آمد</p>
                                    <p className="mt-1.5 text-sm leading-7 text-white/55">لطفاً چند لحظه دیگر صفحه را دوباره باز کنید.</p>
                                </>
                            ) : needsSub ? (
                                <>
                                    <p className="flex items-center gap-2 font-semibold">
                                        <Lock size={16} className="text-[#14c78b]" />
                                        اشتراک شما به پایان رسیده
                                    </p>
                                    <p className="mt-1.5 text-sm leading-7 text-white/55">
                                        برای تماشای {what} {item.title}، اشتراک الان‌بین را تمدید کنید.
                                    </p>
                                    <Link
                                        href="/subscription"
                                        data-umami-event="renew-click"
                                        data-umami-event-from="title-page"
                                        className="mt-4 inline-flex rounded-lg bg-[#14c78b] px-6 py-3 text-sm font-bold text-[#0B0F14] transition hover:bg-[#10b981]"
                                    >
                                        تهیه اشتراک
                                    </Link>
                                </>
                            ) : (
                                <>
                                    <p className="flex items-center gap-2 font-semibold">
                                        <Gift size={16} className="text-[#14c78b]" />
                                        {what} {item.title} را همین حالا ببینید
                                    </p>
                                    <p className="mt-1.5 text-sm leading-7 text-white/55">
                                        با ثبت‌نام، {TRIAL_LABEL} رایگان به همه‌ی فیلم‌ها، سریال‌ها و پخش زنده دسترسی دارید؛ بدون کارت بانکی.
                                    </p>
                                    <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                                        <Link
                                            href="/register"
                                            data-umami-event="trial-cta"
                                            data-umami-event-from={`${kind}-page`}
                                            className="inline-flex items-center justify-center rounded-lg bg-[#14c78b] px-6 py-3 text-sm font-bold text-[#0B0F14] transition hover:bg-[#10b981]"
                                        >
                                            {TRIAL_CTA}
                                        </Link>
                                        <Link
                                            href="/login"
                                            className="inline-flex items-center justify-center rounded-lg border border-white/15 px-6 py-3 text-sm font-bold text-white transition hover:border-white/30 hover:bg-white/[0.04]"
                                        >
                                            قبلاً ثبت‌نام کرده‌ام
                                        </Link>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </section>

                {!isMovie && seasons.size > 0 && (
                    <section className="mt-12">
                        <h2 className="mb-5 text-xl font-bold">قسمت‌های سریال {item.title}</h2>
                        <div className="space-y-7">
                            {[...seasons.entries()].map(([season, eps]) => (
                                <div key={season}>
                                    {seasons.size > 1 && <h3 className="mb-3 text-sm font-semibold text-white/60">فصل {fa(season)}</h3>}
                                    <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                        {eps.map((ep) => (
                                            <li
                                                key={ep._id}
                                                className="flex items-center gap-3 rounded-md border border-white/[0.06] bg-[#11151c] px-3.5 py-2.5 text-sm"
                                            >
                                                <Lock size={13} className="shrink-0 text-white/30" />
                                                <span className="text-white/80">قسمت {fa(ep.episodeNumber)}</span>
                                                {cleanTitle(ep) && <span className="truncate text-white/45">{cleanTitle(ep)}</span>}
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </main>
    );
}
