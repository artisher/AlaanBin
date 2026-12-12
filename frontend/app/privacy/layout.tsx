import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "حریم خصوصی",
    description: "سیاست حریم خصوصی الان‌بین و اطلاعاتی که از کاربران نگهداری می‌شود.",
    alternates: { canonical: "/privacy" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <>
            {children}
        </>
    );
}
