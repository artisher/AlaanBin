"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { loadWebApp, useInTelegram } from "@/lib/telegram";

const ROOT_PAGES = new Set(["/", "/home", "/tg"]);

/** Inside Telegram only: full height, site colours and Telegram's own back button. */
export default function TelegramBridge() {
    const inTelegram = useInTelegram();
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        if (!inTelegram) return;
        loadWebApp().then((app) => {
            if (!app) return;
            app.ready();
            app.expand();
            if (app.isVersionAtLeast("6.1")) {
                app.setHeaderColor?.("#0B0F14");
                app.setBackgroundColor?.("#0B0F14");
            }
            if (app.isVersionAtLeast("7.7")) app.disableVerticalSwipes?.();
        });
    }, [inTelegram]);

    useEffect(() => {
        if (!inTelegram || ROOT_PAGES.has(pathname)) return;
        const back = () => router.back();
        let cleanup: (() => void) | undefined;
        let active = true;
        loadWebApp().then((app) => {
            if (!active || !app?.isVersionAtLeast("6.1")) return;
            app.BackButton.onClick(back);
            app.BackButton.show();
            cleanup = () => {
                app.BackButton.offClick(back);
                app.BackButton.hide();
            };
        });
        return () => {
            active = false;
            cleanup?.();
        };
    }, [inTelegram, pathname, router]);

    return null;
}
