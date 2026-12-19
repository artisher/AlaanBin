import type { Metadata } from "next";
import { TELEGRAM_SCRIPT, TELEGRAM_START_SCRIPT } from "@/lib/telegram-scripts";
import TelegramStart from "./TelegramStart";

export const metadata: Metadata = {
    title: "الان‌بین در تلگرام",
    robots: { index: false, follow: false },
};

/** Start page of the Mini App (the URL set for the bot). */
export default function TelegramPage() {
    return (
        <>
            {/* blocking on purpose: it has to read the signed data from the URL before anything else */}
            {/* eslint-disable-next-line @next/next/no-sync-scripts */}
            <script src={TELEGRAM_SCRIPT} />
            <script dangerouslySetInnerHTML={{ __html: TELEGRAM_START_SCRIPT }} />
            <TelegramStart />
        </>
    );
}
