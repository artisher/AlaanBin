import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "تماس با ما",
    description: "راه‌های تماس با پشتیبانی الان‌بین: واتساپ، ایمیل و اینستاگرام.",
    alternates: { canonical: "/contactus" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <>
            {children}
        </>
    );
}
