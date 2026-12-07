import { Menu } from "@/components/Menu";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { vazirmatn, outfit } from "./fonts";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./providers/AuthProvider";


import type { Metadata, Viewport } from 'next'
import { pwaMetadata, pwaViewport } from './pwa'
import InstallPrompt from "./install-prompt";
import Script from "next/script";

// Visitor analytics (Umami, cookie-free). Turned on by setting NEXT_PUBLIC_UMAMI_WEBSITE_ID in frontend/.env
const UMAMI_WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const UMAMI_SRC = process.env.NEXT_PUBLIC_UMAMI_SRC || "https://cloud.umami.is/script.js";
export const metadata: Metadata = {
  ...pwaMetadata,
  metadataBase: new URL("https://alanbin.com"),

  title: {
    default: "الان بین | پلتفرم فیلم و سریال",
    template: "%s | الان بین",
  },

  description:
    "الان بین، پلتفرم معرفی و تماشای فیلم‌ها و سریال‌های ایرانی و خارجی؛ اطلاعات آثار، داستان سریال‌ها و جدیدترین محتوا را در الان بین دنبال کنید.",



  robots: {
    index: true,
    follow: true,
  },

  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "https://alanbin.com/",
    siteName: "الان بین",
    title: "الان بین | پلتفرم فیلم و سریال",
    description:
      "فیلم‌ها و سریال‌های ایرانی و خارجی را در پلتفرم الان بین کشف کنید.",
  },
};
export const viewport: Viewport = {
  ...pwaViewport,
};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body className={`${vazirmatn.variable} ${outfit.variable} ${vazirmatn.className} 
bg-[#0B0F14] overflow-x-hidden`}
      >

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "الان بین",
              alternateName: "AlanBin",
              url: "https://alanbin.com/",
            }),
          }}
        />
        <AuthProvider>

          <Menu />

          {children}
          <InstallPrompt />
          <Footer />

          <Toaster
            position="top-center"
            reverseOrder={false}
          />

          {UMAMI_WEBSITE_ID && (
            <Script
              src={UMAMI_SRC}
              data-website-id={UMAMI_WEBSITE_ID}
              data-domains="alanbin.com"
              strategy="afterInteractive"
            />
          )}

        </AuthProvider>
      </body>
    </html>
  );
}
