import type { Metadata } from "next";
import { Suspense } from "react";
import MoviesPage from "./MoviesPage";
import CatalogIndex from "@/components/CatalogIndex";
import { getCatalog } from "@/lib/seo";

export const revalidate = 600;

export const metadata: Metadata = {
    title: "تماشای آنلاین فیلم ایرانی | آرشیو فیلم‌ها",
    description: "آرشیو فیلم‌های ایرانی و خارجی برای تماشای آنلاین در خارج از کشور؛ با کیفیت بالا و بدون تبلیغات در الان‌بین.",
    alternates: {
        canonical: "/movies",
    },
};

export default async function Page() {
    const { movies } = await getCatalog();
    return (
        <>
        <Suspense
            fallback={
                <main
                    dir="rtl"
                    className="min-h-screen bg-[#0B0F14]"
                />
            }
        >
            <MoviesPage />
        </Suspense>
        <CatalogIndex kind="movie" items={movies} />
        </>
    );
}