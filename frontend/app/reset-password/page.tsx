"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, EyeOff, Lock } from "lucide-react";

import { AuthShell, Field, SubmitButton } from "@/components/AuthShell";
import { useAuth } from "@/app/providers/AuthProvider";

function ResetPasswordForm() {
    const router = useRouter();
    const params = useSearchParams();
    const { refreshUser } = useAuth();
    const token = params.get("token") || "";

    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [show, setShow] = useState(false);
    const [loading, setLoading] = useState(false);

    const validLink = /^[a-f0-9]{64}$/.test(token);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading) return;
        if (password.length < 8) return toast.error("رمز عبور باید حداقل ۸ کاراکتر باشد.");
        if (password !== confirm) return toast.error("تکرار رمز عبور یکسان نیست.");

        try {
            setLoading(true);
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/reset-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ token, password }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                toast.error(data.message || "تغییر رمز انجام نشد.");
                return;
            }
            toast.success("رمز عبور تغییر کرد و وارد حساب شدید.");
            await refreshUser().catch(() => {});
            router.refresh();
            router.push("/home");
        } catch {
            toast.error("خطایی در اتصال به سرور رخ داد.");
        } finally {
            setLoading(false);
        }
    };

    if (!validLink) {
        return (
            <div className="space-y-5 text-center">
                <p className="text-sm leading-7 text-white/55">
                    این لینک کامل نیست یا معتبر نیست. لطفاً دوباره درخواست تغییر رمز بدهید.
                </p>
                <Link
                    href="/login/forget-password"
                    className="tv-focus flex h-12 w-full items-center justify-center rounded-md bg-[#14c78b] text-sm font-semibold text-[#0B0F14]"
                >
                    درخواست لینک جدید
                </Link>
            </div>
        );
    }

    const eye = (
        <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
            className="shrink-0 cursor-pointer text-white/35 transition-colors hover:text-white"
        >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
    );

    return (
        <form onSubmit={submit} className="space-y-5">
            <Field
                label="رمز عبور جدید"
                icon={Lock}
                ltr
                type={show ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="حداقل ۸ کاراکتر"
                trailing={eye}
            />
            <Field
                label="تکرار رمز عبور جدید"
                icon={Lock}
                ltr
                type={show ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
            />
            <SubmitButton loading={loading}>{loading ? "در حال ذخیره..." : "ذخیره رمز جدید"}</SubmitButton>
        </form>
    );
}

export default function ResetPasswordPage() {
    return (
        <AuthShell
            tag="NEW PASSWORD"
            title="انتخاب رمز جدید"
            subtitle="بعد از ذخیره، روی همه‌ی دستگاه‌های دیگر از حساب خارج می‌شوید."
            footer={
                <Link href="/login" className="font-medium text-[#14c78b] hover:underline">
                    بازگشت به صفحه ورود
                </Link>
            }
        >
            <Suspense fallback={<div className="h-40" />}>
                <ResetPasswordForm />
            </Suspense>
        </AuthShell>
    );
}
