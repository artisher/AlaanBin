import type { Metadata } from "next";
import { Cta } from "@/components/Cta";
import { LandingPricing } from "@/components/LandingPricing";
import { LandingHero } from "@/components/LandingHero";
import { LandingCompare } from "@/components/LandingCompare";
import { LandingGift } from "@/components/LandingGift";
import TvNav from "@/components/TvNav";
import { DeviceShowcase } from "@/components/DeviceShowcase";
import { WhyAlanbin } from "@/components/WhyAlanbin";

const TITLE = "الان‌بین | فیلم و سریال ایرانی و پخش زنده، همه یک‌جا";
const DESCRIPTION =
  "فیلم و سریال ایرانی و پخش زنده‌ی فارسی در یک سایت، بدون گشتن و بدون تبلیغ. روی موبایل، کامپیوتر و تلویزیون. ۲۴ ساعت رایگان، بدون کارت بانکی.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "https://alanbin.com/",
    siteName: "الان بین",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function Home() {
  return (
    <div className="overflow-x-clip">
      <TvNav />
      <LandingHero />
      <LandingCompare />
      <WhyAlanbin />
      <DeviceShowcase />
      <LandingGift />
      <LandingPricing />
      <Cta />
    </div>
  );
}