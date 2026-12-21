"use client";

import { useAuth } from "@/app/providers/AuthProvider";
import SiteStarsBuy from "./SiteStarsBuy";

/** Cheapest real payment, for trying out the checkout. The server also refuses it for anyone but admins. */
export default function TestPlan() {
    const { user } = useAuth();
    if (user?.role !== "admin") return null;

    return (
        <section className="tg-hide mb-8 flex flex-col gap-4 rounded-lg border border-dashed border-[#e3a64a]/50 bg-[#11151c] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h2 className="font-semibold">پلن تست پرداخت</h2>
                <p className="mt-1 text-sm leading-7 text-white/55">۱ روز با ۱ Star. فقط ادمین این پلن را می‌بیند.</p>
            </div>
            <div className="w-full sm:w-56">
                <SiteStarsBuy planId="test" />
            </div>
        </section>
    );
}
