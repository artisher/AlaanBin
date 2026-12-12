import type { Metadata } from "next";
import LiveClient from "./LiveClient";

export const metadata: Metadata = {
    title: "پخش زنده شبکه‌های ایرانی | تماشای آنلاین تلویزیون ایران",
    description:
        "پخش زنده شبکه یک، دو، سه، ورزش، خبر، نسیم، آی‌فیلم، نمایش و پویا به‌صورت آنلاین در خارج از کشور، بدون ماهواره؛ روی موبایل، کامپیوتر و تلویزیون در الان‌بین.",
    alternates: { canonical: "/live" },
};

export default function Page() {
    return <LiveClient />;
}
