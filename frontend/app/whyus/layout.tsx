import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "چرا الان‌بین؟",
    description: "چرا الان‌بین: آرشیو فیلم و سریال ایرانی، پخش زنده، بدون تبلیغات، با کیفیت بالا و قابل تماشا روی همه‌ی دستگاه‌ها.",
    alternates: { canonical: "/whyus" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <>
            {children}
        </>
    );
}
