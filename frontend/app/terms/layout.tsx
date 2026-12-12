import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "قوانین و مقررات",
    description: "قوانین و مقررات استفاده از الان‌بین.",
    alternates: { canonical: "/terms" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <>
            {children}
        </>
    );
}
