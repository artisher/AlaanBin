import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { faqJsonLd } from "@/lib/faq";

export const metadata: Metadata = {
    title: "سوالات متداول",
    description: "جواب سؤال‌های رایج درباره‌ی الان‌بین: دوره‌ی رایگان، قیمت و پرداخت اشتراک، شبکه‌های زنده، دستگاه‌ها و پشتیبانی.",
    alternates: { canonical: "/faq" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <JsonLd data={faqJsonLd()} />
            {children}
        </>
    );
}
