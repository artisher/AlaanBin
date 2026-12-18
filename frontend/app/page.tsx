import type { Metadata } from "next";
import { Cta } from "@/components/Cta";
import { LandingPricing } from "@/components/LandingPricing";
import { LandingHero } from "@/components/LandingHero";
import { DeviceShowcase } from "@/components/DeviceShowcase";
import { WhyAlanbin } from "@/components/WhyAlanbin";

export const metadata: Metadata = {
  title: { absolute: "الان‌بین | تماشای آنلاین فیلم، سریال و پخش زنده ایرانی در خارج از کشور" },
  description:
    "تماشای آنلاین فیلم‌ها و سریال‌های ایرانی و پخش زنده شبکه‌های ایران از هر جای دنیا؛ بدون تبلیغات، با کیفیت بالا، روی موبایل، کامپیوتر و تلویزیون.",
  alternates: {
    canonical: "/",
  },
};

export default function Home() {
  return (
    <div className="overflow-x-hidden">
      {/* page heading for search engines and screen readers; the hero slider has no text heading */}
      <h1 className="sr-only">الان‌بین؛ تماشای آنلاین فیلم، سریال و پخش زنده ایرانی در خارج از کشور</h1>
      <LandingHero />
      <WhyAlanbin />
      <DeviceShowcase />
      <LandingPricing />
      <Cta />
    </div>
  );
}