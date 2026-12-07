"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Mail, MailCheck, MessageCircle } from "lucide-react";

import { AuthShell, Field, SubmitButton } from "@/components/AuthShell";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgetPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState<false | "mail" | "nomail">(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading) return;
        if (!EMAIL_RE.test(email.trim())) return toast.error("لطفاً یک ایمیل معتبر وارد کنید.");

        try {
            setLoading(true);
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/forgot-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim() }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                toast.error(data.message || "ارسال لینک انجام نشد.");
                return;
            }
            setSent(data.mailEnabled === false ? "nomail" : "mail");
        } catch {
            toast.error("خطایی در اتصال به سرور رخ داد.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell
            tag="RESET PASSWORD"
            title="بازیابی رمز عبور"
            subtitle="ایمیل حساب خود را وارد کنید تا لینک انتخاب رمز جدید برایتان ارسال شود."
            footer={
                <Link href="/login" className="font-medium text-[#14c78b] hover:underline">
                    بازگشت به صفحه ورود
                </Link>
            }
        >
            {sent === "nomail" ? (
                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-5 text-center">
                    <MessageCircle size={32} className="mx-auto text-[#14c78b]" />
                    <p className="mt-3 font-semibold">بازیابی از طریق واتساپ</p>
                    <p className="mt-2 text-sm leading-7 text-white/55">
                        ارسال ایمیل موقتاً در دسترس نیست. لطفاً در واتساپ پیام دهید تا رمز شما تغییر داده شود.
                    </p>
                    <a
                        href="https://wa.me/4367761821284"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 flex h-11 items-center justify-center gap-2 rounded-md bg-[#14c78b] text-sm font-semibold text-[#0B0F14]"
                    >
                        <MessageCircle size={16} />
                        پیام در واتساپ
                    </a>
                </div>
            ) : sent ? (
                <div className="rounded-lg border border-[#14c78b]/30 bg-[#14c78b]/[0.06] p-5 text-center">
                    <MailCheck size={32} className="mx-auto text-[#14c78b]" />
                    <p className="mt-3 font-semibold">ایمیل را بررسی کنید</p>
                    <p className="mt-2 text-sm leading-7 text-white/55">
                        اگر <span dir="ltr" className="text-white/80">{email.trim()}</span> در الان‌بین حساب داشته باشد،
                        لینک تغییر رمز تا چند دقیقه‌ی دیگر می‌رسد. پوشه‌ی Spam را هم نگاه کنید. لینک تا ۱ ساعت معتبر است.
                    </p>
                </div>
            ) : (
                <form onSubmit={submit} className="space-y-5">
                    <Field
                        label="ایمیل"
                        icon={Mail}
                        ltr
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                    />
                    <SubmitButton loading={loading}>ارسال لینک تغییر رمز</SubmitButton>
                </form>
            )}

            <a
                href="https://wa.me/4367761821284"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex items-center justify-center gap-2 text-xs text-white/45 transition-colors hover:text-[#14c78b]"
            >
                <MessageCircle size={14} />
                ایمیل نرسید؟ در واتساپ پیام دهید
            </a>
        </AuthShell>
    );
}
