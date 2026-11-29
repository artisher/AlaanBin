"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";

import { useAuth } from "@/app/providers/AuthProvider";
import { AuthShell, Field, SubmitButton } from "@/components/AuthShell";

export const LoginComponent = () => {
    const router = useRouter();
    const { refreshUser } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading) return;

        try {
            setLoading(true);
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ email: email.trim(), password }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                toast.error(data.message || "خطا در ورود به حساب کاربری");
                return;
            }

            toast.success("با موفقیت وارد شدید.");
            await refreshUser();
            router.refresh();
            router.replace("/home");
        } catch (err) {
            console.error("LOGIN ERROR:", err);
            toast.error("خطایی در اتصال به سرور رخ داد.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell
            tag="SIGN IN"
            title="ورود به حساب"
            subtitle="برای ادامه تماشا وارد حساب کاربری خود شوید."
            footer={
                <>
                    حساب کاربری ندارید؟{" "}
                    <Link href="/register" className="font-medium text-[#14c78b] hover:underline">
                        ثبت‌نام کنید
                    </Link>
                </>
            }
        >
            <form onSubmit={handleLogin} className="space-y-5">
                <Field
                    label="ایمیل"
                    icon={Mail}
                    ltr
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@email.com"
                />

                <div>
                    <Field
                        label="رمز عبور"
                        icon={Lock}
                        ltr
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        trailing={
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
                                className="shrink-0 cursor-pointer text-white/35 transition-colors hover:text-white"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        }
                    />
                    <div className="mt-2 text-left">
                        <Link href="/login/forget-password" className="text-xs text-white/45 transition-colors hover:text-[#14c78b]">
                            رمز عبور را فراموش کرده‌اید؟
                        </Link>
                    </div>
                </div>

                <SubmitButton loading={loading}>{loading ? "در حال ورود..." : "ورود"}</SubmitButton>
            </form>
        </AuthShell>
    );
};