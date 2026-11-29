"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Film, Radio, Tv } from "lucide-react";

const FEATURES = [
    { icon: Film, title: "فیلم و سریال", text: "آرشیو فیلم‌ها و سریال‌های ایرانی و خارجی" },
    { icon: Radio, title: "پخش زنده", text: "شبکه‌های ایرانی و بین‌المللی، بدون وقفه" },
    { icon: Tv, title: "روی تلویزیون", text: "تماشا روی موبایل، کامپیوتر و Smart TV" },
];

export function AuthShell({
    tag,
    title,
    subtitle,
    children,
    footer,
    wide,
}: {
    tag: string;
    title: string;
    subtitle: string;
    children: ReactNode;
    footer: ReactNode;
    wide?: boolean;
}) {
    return (
        <main dir="rtl" className="relative min-h-screen overflow-hidden bg-[#0B0F14] text-white">
            {/* Background: CSS only */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{
                    backgroundImage: "radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px)",
                    backgroundSize: "22px 22px",
                    maskImage: "radial-gradient(ellipse 80% 70% at 70% 30%, #000 0%, transparent 75%)",
                    WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 70% 30%, #000 0%, transparent 75%)",
                }}
            />
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-[520px]"
                style={{ background: "radial-gradient(ellipse 55% 100% at 85% 0%, rgba(20,199,139,0.13), transparent 70%)" }}
            />

            <div className="relative mx-auto flex min-h-screen max-w-6xl items-center px-5 py-10 sm:px-8">
                <div className={`grid w-full items-center gap-12 ${wide ? "lg:grid-cols-[1fr_1.35fr]" : "lg:grid-cols-[1fr_1fr]"}`}>
                    {/* Brand side — desktop only */}
                    <aside className="hidden lg:block">
                        <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#14c78b]" />
                            <span className="text-[11px] font-semibold tracking-[0.15em] text-white/60">ALANBIN</span>
                        </div>
                        <h2 className="text-4xl font-bold leading-tight tracking-tight">
                            همه‌چیز برای تماشا،
                            <br />
                            <span className="text-[#14c78b]">یک‌جا.</span>
                        </h2>
                        <p className="mt-4 max-w-sm text-sm leading-7 text-white/45">
                            فیلم، سریال و پخش زنده شبکه‌ها برای ایرانیان خارج از کشور.
                        </p>

                        <ul className="mt-10 space-y-3">
                            {FEATURES.map(({ icon: Icon, title, text }) => (
                                <li
                                    key={title}
                                    className="flex max-w-sm items-center gap-4 rounded-lg border border-white/[0.06] bg-white/[0.02] p-4"
                                >
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-[#11151c]">
                                        <Icon size={18} className="text-[#14c78b]" />
                                    </span>
                                    <div>
                                        <div className="text-sm font-semibold">{title}</div>
                                        <div className="mt-0.5 text-xs text-white/40">{text}</div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </aside>

                    {/* Form card */}
                    <section className={`relative mx-auto w-full overflow-hidden rounded-lg border border-white/[0.08] bg-[#11151c] ${wide ? "max-w-2xl" : "max-w-md"}`}>
                        <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-[#14c78b] opacity-70" />

                        <div className="p-6 sm:p-8">
                            <div className="mb-8">
                                <span className="mb-3 inline-flex rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] font-semibold tracking-[0.15em] text-white/50">
                                    {tag}
                                </span>
                                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
                                <p className="mt-2 text-sm text-white/45">{subtitle}</p>
                            </div>

                            {children}
                        </div>

                        <div className="border-t border-white/[0.06] bg-white/[0.015] px-6 py-4 text-center text-sm text-white/45 sm:px-8">
                            {footer}
                        </div>
                    </section>
                </div>
            </div>
        </main>
    );
}

export function Field({
    label,
    icon: Icon,
    ltr,
    trailing,
    hint,
    ...input
}: {
    label: string;
    icon: LucideIcon;
    ltr?: boolean;
    trailing?: ReactNode;
    hint?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-white/55">{label}</span>
            <span className="flex h-12 items-center gap-2.5 rounded-md border border-white/[0.08] bg-[#0B0F14] px-3.5 transition-colors focus-within:border-[#14c78b]/60 hover:border-white/15">
                <Icon size={17} className="shrink-0 text-white/30" />
                <input
                    {...input}
                    dir={ltr ? "ltr" : undefined}
                    className={`h-full w-full bg-transparent text-sm text-white outline-none placeholder:text-white/25 ${ltr ? "text-left" : ""}`}
                />
                {trailing}
            </span>
            {hint}
        </label>
    );
}

export function SubmitButton({ loading, children }: { loading: boolean; children: ReactNode }) {
    return (
        <button
            type="submit"
            disabled={loading}
            className="tv-focus flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#14c78b] text-sm font-semibold text-[#0B0F14] transition-[transform,opacity] duration-200 hover:scale-[1.01] disabled:cursor-wait disabled:opacity-70 disabled:hover:scale-100"
        >
            {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0B0F14]/25 border-t-[#0B0F14]" />}
            {children}
        </button>
    );
}