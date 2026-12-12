
import type { Metadata } from "next";
import SeriesListClient from "./SeriesListClient";
import CatalogIndex from "@/components/CatalogIndex";
import { getCatalog } from "@/lib/seo";

export const revalidate = 600;

export const metadata: Metadata = {
    title: "تماشای آنلاین سریال ایرانی | آرشیو سریال‌ها",
    description:
        "آرشیو سریال‌های ایرانی برای تماشای آنلاین در خارج از کشور؛ همه‌ی قسمت‌ها با کیفیت بالا و بدون تبلیغات در الان‌بین.",
    alternates: {
        canonical: "/series",
    },
    openGraph: {
        title: "تماشای آنلاین سریال ایرانی | الان‌بین",
        description:
            "سریال‌های ایرانی و خارجی را در پلتفرم الان بین کشف کنید.",
        url: "https://alanbin.com/series",
        siteName: "الان‌بین",
        locale: "fa_IR",
        type: "website",
    },
};

export default async function Page() {
    const { series } = await getCatalog();
    return (
        <>
            <SeriesListClient />
            <CatalogIndex kind="series" items={series} />
        </>
    );
}
