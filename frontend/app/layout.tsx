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
import TelegramBridge from "@/components/TelegramBridge";
import { TELEGRAM_FLAG_SCRIPT } from "@/lib/telegram-scripts";

// Visitor analytics (Umami, cookie-free). Turned on by setting NEXT_PUBLIC_UMAMI_WEBSITE_ID in frontend/.env
const UMAMI_WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const UMAMI_SRC = process.env.NEXT_PUBLIC_UMAMI_SRC || "https://cloud.umami.is/script.js";
export const metadata: Metadata = {
  ...pwaMetadata,
  metadataBase: new URL("https://alanbin.com"),

  title: {
    default: "الان بین | پلتفرم فیلم و سریال",
    template: "%s | الان‌بین",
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
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className={`${vazirmatn.variable} ${outfit.variable} ${vazirmatn.className} 
bg-[#0B0F14] overflow-x-hidden`}
      >
        <script dangerouslySetInnerHTML={{ __html: TELEGRAM_FLAG_SCRIPT }} />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": "https://alanbin.com/#website",
                  name: "الان‌بین",
                  alternateName: ["AlanBin", "الان بین"],
                  url: "https://alanbin.com/",
                  inLanguage: "fa",
                  publisher: { "@id": "https://alanbin.com/#organization" },
                },
                {
                  "@type": "Organization",
                  "@id": "https://alanbin.com/#organization",
                  name: "الان‌بین",
                  alternateName: ["AlanBin", "الان بین"],
                  url: "https://alanbin.com/",
                  logo: "https://alanbin.com/icons/icon-512.png",
                  description: "پلتفرم تماشای آنلاین فیلم، سریال و پخش زنده ایرانی برای ایرانیان خارج از کشور",
                  sameAs: ["https://www.instagram.com/alanbin.tv", "https://t.me/alanbintv"],
                  contactPoint: {
                    "@type": "ContactPoint",
                    contactType: "customer support",
                    email: "support@alanbin.com",
                    telephone: "+43-677-618-21284",
                    availableLanguage: ["fa", "en", "de"],
                  },
                },
              ],
            }),
          }}
        />
        <AuthProvider>

          <Menu />

          {children}
          <InstallPrompt />
          <TelegramBridge />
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
