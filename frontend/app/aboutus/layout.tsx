import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "درباره‌ی ما",
    description: "الان‌بین، پلتفرم تماشای آنلاین فیلم، سریال و پخش زنده‌ی شبکه‌های ایرانی برای ایرانیان خارج از کشور.",
    alternates: { canonical: "/aboutus" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <>
            {children}
        </>
    );
}
