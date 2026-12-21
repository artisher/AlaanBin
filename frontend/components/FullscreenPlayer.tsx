"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize, X } from "lucide-react";

type PhoneVideo = HTMLVideoElement & {
    webkitEnterFullscreen?: () => void;
    webkitSupportsFullscreen?: boolean;
    webkitDisplayingFullscreen?: boolean;
};

const BACK_KEYS = ["Escape", "GoBack", "BrowserBack", "XF86Back"];
const SEEK_SECONDS = 10;

/**
 * Wraps one <video> and adds a full-screen button that also works where the browser's own button is missing:
 * 1. normal full screen, 2. the iPhone video player, 3. the video fills the page (in-app browsers such as Telegram's).
 */
export default function FullscreenPlayer({
    children,
    className = "",
    hideButton = false,
}: {
    children: ReactNode;
    className?: string;
    hideButton?: boolean;
}) {
    const frameRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [filling, setFilling] = useState(false);

    const enter = async () => {
        const video = frameRef.current?.querySelector<PhoneVideo>("video");
        if (!video) return;
        video.play().catch(() => {});

        let done = false;
        const isFull = () => document.fullscreenElement === video || !!video.webkitDisplayingFullscreen;
        try {
            if (document.fullscreenEnabled && video.requestFullscreen) {
                // some in-app browsers accept the call and then never answer
                await Promise.race([video.requestFullscreen(), new Promise((r) => setTimeout(r, 1000))]);
                done = isFull();
            } else if (video.webkitSupportsFullscreen && video.webkitEnterFullscreen) {
                video.webkitEnterFullscreen();
                await new Promise((r) => setTimeout(r, 1000));
                done = isFull();
            }
        } catch {
            // falls through to filling the page
        }
        video.focus({ preventScroll: true });
        if (!done) {
            setFilling(true);
            return;
        }
        const orientation = screen.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
        orientation?.lock?.("landscape").catch(() => {});
    };

    const leave = useCallback(() => {
        setFilling(false);
        buttonRef.current?.focus({ preventScroll: true });
    }, []);

    // the page behind must not scroll while the video fills it
    useEffect(() => {
        if (!filling) return;
        const root = document.documentElement;
        root.classList.add("player-filling");
        return () => root.classList.remove("player-filling");
    }, [filling]);

    // TV remote and keyboard while full screen
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const video = frameRef.current?.querySelector("video");
            if (!video || (!filling && document.fullscreenElement !== video)) return;
            if (filling && BACK_KEYS.includes(e.key)) leave();
            else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
                if (video.paused) video.play().catch(() => {});
                else video.pause();
            } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && Number.isFinite(video.duration)) {
                const step = e.key === "ArrowRight" ? SEEK_SECONDS : -SEEK_SECONDS;
                video.currentTime = Math.min(Math.max(video.currentTime + step, 0), video.duration);
            } else if (!e.key.startsWith("Arrow")) return;
            // keeps the page's own arrow navigation away from the video
            e.preventDefault();
            e.stopPropagation();
        };
        window.addEventListener("keydown", onKeyDown, true);
        return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [filling, leave]);

    return (
        <>
            <div ref={frameRef} className={`${className} ${filling ? "player-fill" : ""}`}>
                {children}
                {filling && (
                    <button
                        type="button"
                        onClick={leave}
                        className="absolute left-1/2 top-3 z-20 flex h-11 -translate-x-1/2 cursor-pointer items-center gap-2 rounded-md bg-black/70 px-4 text-sm font-medium text-white"
                    >
                        <X size={18} aria-hidden />
                        خروج از تمام‌صفحه
                    </button>
                )}
            </div>
            {!hideButton && (
                <button
                    ref={buttonRef}
                    type="button"
                    data-tv-focus
                    onClick={enter}
                    className="tv-focus mt-3 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-white/15 bg-white/[0.04] px-6 text-sm font-semibold text-white transition-colors duration-150 hover:border-white/30 sm:w-auto tv:h-14 tv:text-lg"
                >
                    <Maximize size={18} aria-hidden />
                    تمام‌صفحه
                </button>
            )}
        </>
    );
}
