"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, EyeOff, Globe, Lock, Mail, MapPin, Phone, User } from "lucide-react";

import { useAuth } from "@/app/providers/AuthProvider";
import { AuthShell, Field, SubmitButton } from "@/components/AuthShell";
import { TRIAL_LABEL } from "@/lib/plans";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{8,15}$/;

function passwordStrength(pw: string) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { level: 1, label: "ضعیف", color: "#ef4444" };
    if (score <= 3) return { level: 2, label: "متوسط", color: "#e3a64a" };
    return { level: 3, label: "قوی", color: "#14c78b" };
}

export const RegisterComponent = () => {
    const router = useRouter();
    const { refreshUser } = useAuth();

    const [fullName, setFullName] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [country, setCountry] = useState("");
    const [city, setCity] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const strength = passwordStrength(password);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading) return;

        if (fullName.trim().length < 2) return toast.error("نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد.");
        if (!EMAIL_RE.test(email.trim())) return toast.error("لطفاً یک ایمیل معتبر وارد کنید.");
        if (password.length < 8) return toast.error("رمز عبور باید حداقل ۸ کاراکتر باشد.");
        if (!PHONE_RE.test(phoneNumber.trim())) return toast.error("لطفاً یک شماره موبایل معتبر وارد کنید.");

        try {
            setLoading(true);
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    fullName: fullName.trim(),
                    phoneNumber: phoneNumber.trim(),
                    email: email.trim(),
                    password,
                    country: country.trim(),
                    city: city.trim(),
                }),
            });

            if (!res.headers.get("content-type")?.includes("application/json")) {
                toast.error("سرور پاسخ نامعتبر ارسال کرد.");
                return;
            }

            const data = await res.json();

            if (!res.ok) {
                console.error("REGISTER ERROR:", data);
                toast.error(data.message || "ثبت‌نام انجام نشد.");
                return;
            }

            const trialDays = Number(data.trialDays) || 0;
            toast.success(
                trialDays > 0
                    ? `خوش آمدید! ${trialDays === 1 ? "۲۴ ساعت" : `${trialDays.toLocaleString("fa-IR")} روز`} اشتراک رایگان برای شما فعال شد.`
                    : "حساب کاربری با موفقیت ساخته شد.",
                { duration: 6000 }
            );
            (window as { umami?: { track: (e: string) => void } }).umami?.track("register");
            await refreshUser().catch(() => { });
            router.refresh();
            router.push("/home");
        } catch (err) {
            console.error("REGISTER ERROR:", err);
            toast.error("خطایی در اتصال به سرور رخ داد.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell
            wide
            tag="SIGN UP"
            title="ساخت حساب کاربری"
            subtitle={`ثبت‌نام کن و ${TRIAL_LABEL} رایگان تماشا کن؛ بدون کارت بانکی و بدون پرداخت.`}
            footer={
                <>
                    قبلاً ثبت‌نام کرده‌اید؟{" "}
                    <Link href="/login" className="font-medium text-[#14c78b] hover:underline">
                        وارد شوید
                    </Link>
                </>
            }
        >
            <form onSubmit={handleRegister} className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field
                    label="نام و نام خانوادگی"
                    icon={User}
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثلاً جمشید احمدی"
                />

                <Field
                    label="شماره موبایل"
                    icon={Phone}
                    ltr
                    type="tel"
                    required
                    autoComplete="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    
                />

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

                <Field
                    label="رمز عبور"
                    icon={Lock}
                    ltr
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="حداقل ۸ کاراکتر"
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
                    hint={
                        password ? (
                            <span className="mt-2 flex items-center gap-2">
                                <span className="flex flex-1 gap-1">
                                    {[1, 2, 3].map((i) => (
                                        <span
                                            key={i}
                                            className="h-1 flex-1 rounded-sm"
                                            style={{ background: i <= strength.level ? strength.color : "rgba(255,255,255,0.08)" }}
                                        />
                                    ))}
                                </span>
                                <span className="text-[11px]" style={{ color: strength.color }}>
                                    {strength.label}
                                </span>
                            </span>
                        ) : null
                    }
                />

                <Field
                    label="کشور"
                    icon={Globe}
                    type="text"
                    autoComplete="country-name"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="مثلاً اتریش"
                />

                <Field
                    label="شهر"
                    icon={MapPin}
                    type="text"
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="مثلاً وین"
                />

                <div className="mt-1 md:col-span-2">
                    <SubmitButton loading={loading}>{loading ? "در حال ساخت حساب..." : "ثبت‌نام"}</SubmitButton>
                </div>
            </form>
        </AuthShell>
    );
};