import express from 'express';
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import cors from 'cors';
import mongoose from 'mongoose';
import checkStreamAccess, { signStreamToken } from "./middleware/stream.middleware";
import blockTrialUsers from "./middleware/paid.middleware";
import { Movie } from './models/Movie';
import { Series } from "./models/Series";
import { Episode } from "./models/Episode";
import { Setting } from "./models/Setting";
import { ensureSlugs, keyQuery } from "./lib/slug";

import { User } from './models/User';
import checkSubscription from './middleware/auth.middleware';
import { adminMiddleware } from './middleware/admin';
import dotenv from "dotenv";
import { Request } from './models/Request';
import fs from "fs";
import multer from "multer";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { randomUUID } from "crypto";
import { Readable } from "stream";
import crypto from "crypto";

import monitoringRoutes from "./monitoring/monitoring.routes";
import fifaLiveRoutes from "./live/international/fifa.routes";
import euronewsLiveRoutes from "./live/international/euronews.routes";
import persianaMusicLiveRoutes from "./live/international/persiana-music.routes";
import redBullTvLiveRoutes from "./live/international/redbull-tv.routes";
import farsLiveRoutes from "./live/international/fars.routes";
import superTennisLiveRoutes from "./live/international/super-tennis.routes";
import gemLiveRoutes from "./live/international/gem.routes";
import bbcPersianLiveRoutes from "./live/international/bbc-persian.routes";
import projectLeonLiveRoutes from "./live/international/project-leon.routes";
import voaLiveRoutes from "./live/international/voa.routes";
import iranInternationalLiveRoutes from "./live/international/iran-international.routes";
import rateLimit from "express-rate-limit";
import { isOnTrial,
    clearAuthCookie,
    emailQuery,
    EMAIL_RE,
    hasActiveSubscription,
    issueAuthCookie,
    str,
    tokenMatchesUser,
} from "./lib/auth-utils";
import { mailEnabled, resetPasswordEmail, sendMail } from "./lib/mailer";
import { createTelegramRouter } from "./telegram/routes";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.APP_ENV === "production";
const execFileAsync = promisify(execFile);

// MKV -> MP4 episode conversions run one at a time in the background,
// so the admin panel never waits minutes for a response and repeated
// clicks don't start several ffmpeg processes on the storage box.
const episodeConversions = new Map<string, Promise<void>>();
let conversionChain: Promise<void> = Promise.resolve();
function enqueueConversion(task: () => Promise<void>): Promise<void> {
    const run = conversionChain.then(task, task);
    conversionChain = run.catch(() => {});
    return run;
}

// behind nginx: take the client IP from the X-Forwarded-For header nginx adds (needed for rate limits)
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Brute-force protection for the auth endpoints (per client IP)
const limiterMessage = (message: string) => ({ message });
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: limiterMessage("تعداد تلاش‌های ناموفق زیاد بود. لطفاً ۱۵ دقیقه دیگر دوباره امتحان کنید."),
});
const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: limiterMessage("تعداد ثبت‌نام‌ها از این اینترنت زیاد بود. لطفاً یک ساعت دیگر امتحان کنید."),
});
const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: limiterMessage("درخواست‌ها زیاد بود. لطفاً یک ساعت دیگر دوباره امتحان کنید."),
});

// used so a login for an unknown email takes as long as a wrong password
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("alanbin-timing-placeholder", 10);
const TRIAL_DAYS = Math.max(0, Number(process.env.TRIAL_DAYS ?? 1));
const SITE_URL = (process.env.CLIENT_URL || "https://alanbin.com").replace(/\/+$/, "");
// تنظیمات امنیتی و پارس کردن داده‌ها
app.use(
    cors({
        origin: [
            "http://localhost:3000",
            "https://alanbin.com",
            "https://www.alanbin.com"
        ],
        credentials: true,
    })
); // اجازه دسترسی از فرانت
app.use(express.json()); // خواندن داده‌های JSON
app.use(cookieParser());

// Old in-app proxies for tv1/tv3/varzesh/irinn. Live TV is now served by nginx (/live/...),
// these had no login check on their segment routes, so they are switched off.
app.use(["/api/live/tv1", "/api/live/tv3", "/api/live/varzesh", "/api/live/irinn"], (_req, res) => {
    res.status(410).json({ message: "gone" });
});

// Live access check: login + active subscription (used by nginx auth_request and LivePlayer)
app.get("/api/live/access", checkStreamAccess, (_req, res) => {
    res.status(204).end();
});
// paid-only channels (RJ TV, PMC Music, Euronews, FIFA+, Red Bull TV): no free-trial access
app.get("/api/live/access-paid", checkStreamAccess, (_req, res) => {
    if (isOnTrial(res.locals.streamUser)) {
        return res.status(403).json({ success: false, code: "TRIAL_NOT_ALLOWED" });
    }
    res.status(204).end();
});
app.use(
    "/api/admin/monitoring",
    monitoringRoutes
);

app.use("/api/telegram", createTelegramRouter());

app.use("/api/live/fifa", blockTrialUsers, fifaLiveRoutes);
app.use("/api/live/euronews", blockTrialUsers, euronewsLiveRoutes);
app.use("/api/live/persiana-music", persianaMusicLiveRoutes);
app.use("/api/live/redbull-tv", blockTrialUsers, redBullTvLiveRoutes);
app.use("/api/live/fars", farsLiveRoutes);
app.use("/api/live/super-tennis", superTennisLiveRoutes);
app.use("/api/live/gem", gemLiveRoutes);
app.use("/api/live/bbc-persian", bbcPersianLiveRoutes);
app.use("/api/live/project-leon", projectLeonLiveRoutes);
app.use("/api/live/voa", voaLiveRoutes);
app.use("/api/live/iran-international", iranInternationalLiveRoutes);


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "/mnt/alanbin/movies");
    },

    filename: (req, file, cb) => {
        const filename = Buffer
            .from(file.originalname, "latin1")
            .toString("utf8");

        cb(null, filename);
    }
});


//poster 
const posterStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "/mnt/alanbin/posters");
    },

    filename: (req, file, cb) => {
        const extension = path
            .extname(file.originalname)
            .toLowerCase();

        const filename = `poster-${randomUUID()}${extension}`;

        cb(null, filename);
    }
});

const posterUpload = multer({
    storage: posterStorage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return cb(
                new Error("فرمت پوستر مجاز نیست")
            );
        }

        cb(null, true);
    }
});



const upload = multer({
    storage,

    limits: {
        fileSize: 5 * 1024 * 1024 * 1024,
    },

    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();

        if (ext !== ".mp4") {
            return cb(new Error("فقط فایل MP4 مجاز است"));
        }

        cb(null, true);
    }
});
app.post(
    "/api/admin/storage/upload",
    checkSubscription,
    adminMiddleware,
    upload.single("video"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "فایلی ارسال نشده است"
                });
            }

            res.status(201).json({
                success: true,
                message: "فیلم با موفقیت در Storage آپلود شد",
                filename: req.file.filename,
                size: req.file.size,
                videoUrl: `/videos/${req.file.filename}`
            });

        } catch (err: any) {
            console.error("UPLOAD ERROR:", err);

            res.status(500).json({
                success: false,
                message: err.message || "خطا در آپلود فیلم"
            });
        }
    }
);
//serve video
app.get(
    "/videos/:filename",
    checkStreamAccess,
    async (req, res) => {
        try {
            const filename = String(req.params.filename);

            if (
                filename.includes("/") ||
                filename.includes("\\") ||
                filename.includes("..") ||
                !filename.toLowerCase().endsWith(".mp4")
            ) {
                return res.status(400).json({
                    message: "نام فایل نامعتبر است"
                });
            }

            res.setHeader(
                "X-Accel-Redirect",
                `/protected-videos/${encodeURIComponent(filename)}`
            );

            res.setHeader(
                "Content-Type",
                "video/mp4"
            );

            res.end();

        } catch (err) {
            console.error("VIDEO ERROR:", err);

            res.status(500).json({
                message: "خطا در دریافت ویدیو"
            });
        }
    }
);

// serve series 
app.get(
    "/series-videos/:seriesName/:filename",
    checkStreamAccess,
    async (req, res) => {
        try {
            const seriesName = String(req.params.seriesName);
            const filename = String(req.params.filename);

            // جلوگیری از Path Traversal
            if (
                seriesName.includes("/") ||
                seriesName.includes("\\") ||
                seriesName.includes("..") ||
                filename.includes("/") ||
                filename.includes("\\") ||
                filename.includes("..") ||
                !filename.toLowerCase().endsWith(".mp4")
            ) {
                return res.status(400).json({
                    message: "مسیر فایل نامعتبر است",
                });
            }

            res.setHeader(
                "X-Accel-Redirect",
                `/protected-series-videos/${encodeURIComponent(seriesName)}/${encodeURIComponent(filename)}`
            );


            res.setHeader("Content-Type", "video/mp4");

            res.end();
        } catch (err) {
            console.error("SERIES VIDEO ERROR:", err);

            res.status(500).json({
                message: "خطا در پخش قسمت سریال",
            });
        }
    }
);



// serve poster
app.get(
    "/posters/:filename",
    checkSubscription,
    async (req, res) => {
        try {
            const filename = String(req.params.filename);

            if (
                filename.includes("/") ||
                filename.includes("\\") ||
                filename.includes("..")
            ) {
                return res.status(400).json({
                    message: "نام فایل نامعتبر است"
                });
            }

            const extension = path
                .extname(filename)
                .toLowerCase();

            const allowedExtensions = [
                ".jpg",
                ".jpeg",
                ".png",
                ".webp"
            ];

            if (!allowedExtensions.includes(extension)) {
                return res.status(400).json({
                    message: "فرمت تصویر مجاز نیست"
                });
            }

            res.setHeader(
                "X-Accel-Redirect",
                `/protected-posters/${encodeURIComponent(filename)}`
            );

            res.setHeader(
                "Content-Type",
                extension === ".jpg" || extension === ".jpeg"
                    ? "image/jpeg"
                    : extension === ".png"
                        ? "image/png"
                        : "image/webp"
            );

            res.setHeader(
                "Cache-Control",
                "public, max-age=86400"
            );

            res.end();

        } catch (err) {
            console.error("POSTER ERROR:", err);

            res.status(500).json({
                message: "خطا در دریافت پوستر"
            });
        }
    }
);



// ===============================
// LIVE VARZESH STREAM
// ===============================

const VARZESH_RELAY_URL =
    process.env.VARZESH_RELAY_URL ||
    "http://10.78.0.1:3001";

type VarzeshSession = {
    createdAt: number;
    refreshRequested: boolean;
    refreshPromise?: Promise<void>;
};

const varzeshSessions = new Map<
    string,
    VarzeshSession
>();

const VARZESH_SESSION_TTL =
    10 * 60 * 1000;


// ===============================
// CREATE SESSION
// ===============================

function createVarzeshSession() {

    const sessionId =
        crypto.randomUUID();

    varzeshSessions.set(
        sessionId,
        {
            createdAt: Date.now(),
            refreshRequested: false,
        }
    );

    return sessionId;
}


// ===============================
// GET SESSION
// ===============================

function getVarzeshSession(
    sessionId: string
) {

    const session =
        varzeshSessions.get(sessionId);

    if (!session) {
        return null;
    }

    if (
        Date.now() -
        session.createdAt >
        VARZESH_SESSION_TTL
    ) {

        varzeshSessions.delete(
            sessionId
        );

        return null;
    }

    session.createdAt =
        Date.now();

    return session;
}


// ===============================
// BUILD PLAYLIST
// ===============================

async function buildVarzeshPlaylist(
    sessionId: string
) {

    const playlistUrl =
        `${VARZESH_RELAY_URL}/live/varzesh`;

    const response =
        await fetch(
            playlistUrl,
            {
                cache: "no-store",
            }
        );

    if (!response.ok) {

        throw new Error(
            `Iran relay playlist failed: ${response.status}`
        );
    }

    const playlist =
        await response.text();

    const lines =
        playlist.split("\n");

    const header =
        lines.filter(
            line =>
                line.startsWith("#EXTM3U") ||
                line.startsWith("#EXT-X-VERSION") ||
                line.startsWith("#EXT-X-TARGETDURATION")
        );

    const segments: string[] = [];

    for (
        let i = 0;
        i < lines.length;
        i++
    ) {

        const line =
            lines[i].trim();

        if (
            line.startsWith("#EXTINF:")
        ) {

            const segment =
                lines[i + 1]?.trim();

            if (
                segment &&
                !segment.startsWith("#")
            ) {

                segments.push(
                    `${line}\n${segment}`
                );
            }
        }
    }

    const lastSegments =
        segments.slice(-10);

    if (!lastSegments.length) {

        throw new Error(
            "No live segments found"
        );
    }

    const sourceMediaSequence =
        Number(
            lines
                .find(line =>
                    line.startsWith("#EXT-X-MEDIA-SEQUENCE:")
                )
                ?.split(":")[1]
        );

    const droppedSegments =
        segments.length - lastSegments.length;

    const mediaSequence =
        Number.isFinite(sourceMediaSequence)
            ? sourceMediaSequence + droppedSegments
            : 0;

    let output = [
        ...header,
        `#EXT-X-MEDIA-SEQUENCE:${mediaSequence}`,
        ...lastSegments,
    ].join("\n");


    /*
     * Relay ایران URL خودش را برمی‌گرداند.
     *
     * ما آن را به endpoint خود AlanBin
     * تبدیل می‌کنیم تا مرورگر مستقیماً
     * به VPS ایران وصل نشود.
     */

    output =
        output
            .split("\n")
            .map(line => {

                const trimmed =
                    line.trim();

                if (
                    !trimmed ||
                    trimmed.startsWith("#")
                ) {
                    return line;
                }

                /*
                 * انتظار داریم چیزی شبیه:
                 *
                 * /varzesh/segment/xxxx.ts
                 */

                const relayUrl =
                    new URL(trimmed, VARZESH_RELAY_URL);

                const target =
                    relayUrl.searchParams.get("url");

                if (!target) {
                    throw new Error("Invalid relay segment URL");
                }

                return (
                    `/api/live/varzesh/segment/` +
                    `${sessionId}/` +
                    `${encodeURIComponent(target)}`
                );
            })
            .join("\n");

    return output;
}


// ===============================
// PLAYLIST
// ===============================

app.get(
    "/api/live/varzesh/index.m3u8",
    checkSubscription,
    async (req, res) => {

        try {

            let sessionId =
                String(
                    req.query.session || ""
                );

            let session =
                sessionId
                    ? getVarzeshSession(
                        sessionId
                    )
                    : null;


            /*
             * اولین درخواست
             */

            if (!session) {

                sessionId =
                    createVarzeshSession();

                session =
                    getVarzeshSession(
                        sessionId
                    );

                if (!session) {

                    throw new Error(
                        "Failed to create Varzesh session"
                    );
                }
            }


            /*
             * اگر frontend بعد از 451
             * refresh خواسته، session را
             * نگه می‌داریم.
             *
             * Relay ایران خودش origin جدید
             * را در درخواست بعدی playlist
             * انتخاب می‌کند.
             */

            if (
                session.refreshRequested
            ) {

                console.log(
                    "🔄 Varzesh relay refresh requested"
                );

                session.refreshRequested =
                    false;
            }


            const playlist =
                await buildVarzeshPlaylist(
                    sessionId
                );


            res.setHeader(
                "Content-Type",
                "application/vnd.apple.mpegurl"
            );

            res.setHeader(
                "Cache-Control",
                "no-store, no-cache, must-revalidate"
            );

            res.setHeader(
                "Access-Control-Allow-Origin",
                "https://www.alanbin.com"
            );

            res.setHeader(
                "X-Varzesh-Session",
                sessionId
            );

            res.setHeader(
                "Access-Control-Expose-Headers",
                "X-Varzesh-Session"
            );

            res.send(
                playlist
            );

        } catch (err) {

            console.error(
                "❌ VARZESH PLAYLIST ERROR:",
                err
            );

            res.status(502).json({
                message:
                    "خطا در دریافت پخش زنده شبکه ورزش"
            });
        }
    }
);


// ===============================
// SEGMENTS
// ===============================

app.get(
    "/api/live/varzesh/segment/:sessionId/:segment",
    async (req, res) => {

        try {

            const sessionId =
                String(
                    req.params.sessionId
                );

            const segment =
                String(
                    req.params.segment
                );

            const session =
                getVarzeshSession(
                    sessionId
                );

            if (!session) {

                return res
                    .status(410)
                    .json({
                        message:
                            "Live session expired"
                    });
            }


            /*
             * Express مقدار route parameter
             * را decode می‌کند.
             */

            let targetUrl: URL;

            try {
                targetUrl = new URL(segment);
            } catch {
                return res.status(400).json({
                    message: "Segment نامعتبر است"
                });
            }

            if (
                targetUrl.protocol !== "https:" ||
                !/\.telewebion\.(net|ir)$/i.test(targetUrl.hostname)
            ) {
                return res.status(400).json({
                    message: "Segment نامعتبر است"
                });
            }

            const relaySegmentUrl =
                `${VARZESH_RELAY_URL}` +
                `/live/varzesh/segment?url=` +
                `${encodeURIComponent(targetUrl.toString())}`;


            console.log(
                "🎬 Varzesh relay segment:",
                segment.slice(0, 30)
            );


            const response =
                await fetch(
                    relaySegmentUrl,
                    {
                        cache: "no-store",
                    }
                );


            if (!response.ok) {

                console.log(
                    "⚠️ Iran relay segment failed:",
                    response.status,
                    "session:",
                    sessionId
                );


                /*
                 * اگر Relay ایران 451 داد،
                 * playlist بعدی باعث می‌شود
                 * Relay دوباره origin را resolve کند.
                 */

                if (
                    response.status === 451
                ) {

                    session.refreshRequested =
                        true;

                    console.log(
                        "🔄 Varzesh relay failover requested"
                    );
                }


                return res
                    .status(response.status)
                    .end();
            }


            if (!response.body) {

                return res
                    .status(502)
                    .end();
            }


            res.setHeader(
                "Content-Type",
                "video/mp2t"
            );

            res.setHeader(
                "Cache-Control",
                "no-store"
            );

            res.setHeader(
                "Access-Control-Allow-Origin",
                "https://www.alanbin.com"
            );


            if (
                response.headers.has(
                    "content-length"
                )
            ) {

                res.setHeader(
                    "Content-Length",
                    response.headers.get(
                        "content-length"
                    )!
                );
            }


            Readable
                .fromWeb(
                    response.body as any
                )
                .pipe(res);

        } catch (err) {

            console.error(
                "❌ VARZESH SEGMENT ERROR:",
                err
            );

            if (!res.headersSent) {

                res
                    .status(502)
                    .end();
            }
        }
    }
);

// ===============================
// LIVE TV1 STREAM
// ===============================

const TV1_RELAY_URL =
    process.env.TV1_RELAY_URL ||
    "http://10.79.0.1:8788";

type Tv1Session = {
    createdAt: number;
    refreshRequested: boolean;
    refreshPromise?: Promise<void>;
};

const tv1Sessions = new Map<
    string,
    Tv1Session
>();

const TV1_SESSION_TTL =
    10 * 60 * 1000;


// ===============================
// CREATE SESSION
// ===============================

function createTv1Session() {

    const sessionId =
        crypto.randomUUID();

    tv1Sessions.set(
        sessionId,
        {
            createdAt: Date.now(),
            refreshRequested: false,
        }
    );

    return sessionId;
}


// ===============================
// GET SESSION
// ===============================

function getTv1Session(
    sessionId: string
) {

    const session =
        tv1Sessions.get(sessionId);

    if (!session) {
        return null;
    }

    if (
        Date.now() -
        session.createdAt >
        TV1_SESSION_TTL
    ) {

        tv1Sessions.delete(
            sessionId
        );

        return null;
    }

    session.createdAt =
        Date.now();

    return session;
}


// ===============================
// BUILD PLAYLIST
// ===============================

async function buildTv1Playlist(
    sessionId: string
) {

    const playlistUrl =
        `${TV1_RELAY_URL}/tv1/index.m3u8`;

    const response =
        await fetch(
            playlistUrl,
            {
                cache: "no-store",
            }
        );

    if (!response.ok) {

        throw new Error(
            `Iran relay playlist failed: ${response.status}`
        );
    }

    const playlist =
        await response.text();

    const lines =
        playlist.split("\n");

    const header =
        lines.filter(
            line =>
                line.startsWith("#EXTM3U") ||
                line.startsWith("#EXT-X-VERSION") ||
                line.startsWith("#EXT-X-TARGETDURATION")
        );

    const segments: string[] = [];

    for (
        let i = 0;
        i < lines.length;
        i++
    ) {

        const line =
            lines[i].trim();

        if (
            line.startsWith("#EXTINF:")
        ) {

            const segment =
                lines[i + 1]?.trim();

            if (
                segment &&
                !segment.startsWith("#")
            ) {

                segments.push(
                    `${line}\n${segment}`
                );
            }
        }
    }

    const lastSegments =
        segments.slice(-10);

    if (!lastSegments.length) {

        throw new Error(
            "No live segments found"
        );
    }

    const sourceMediaSequence =
        Number(
            lines
                .find(line =>
                    line.startsWith("#EXT-X-MEDIA-SEQUENCE:")
                )
                ?.split(":")[1]
        );

    const droppedSegments =
        segments.length - lastSegments.length;

    const mediaSequence =
        Number.isFinite(sourceMediaSequence)
            ? sourceMediaSequence + droppedSegments
            : 0;

    let output = [
        ...header,
        `#EXT-X-MEDIA-SEQUENCE:${mediaSequence}`,
        ...lastSegments,
    ].join("\n");


    /*
     * Relay ایران URL خودش را برمی‌گرداند.
     *
     * آن را به endpoint خود AlanBin
     * تبدیل می‌کنیم تا مرورگر مستقیماً
     * به VPS ایران وصل نشود.
     */

    output =
        output
            .split("\n")
            .map(line => {

                const trimmed =
                    line.trim();

                if (
                    !trimmed ||
                    trimmed.startsWith("#")
                ) {
                    return line;
                }

                /*
                 * انتظار داریم چیزی شبیه:
                 *
                 * /tv1/segment/xxxx.ts
                 */

                if (
                    !trimmed.startsWith(
                        "/tv1/segment/"
                    )
                ) {
                    return line;
                }

                const segment =
                    trimmed.replace(
                        "/tv1/segment/",
                        ""
                    );

                return (
                    `/api/live/tv1/segment/` +
                    `${sessionId}/` +
                    `${encodeURIComponent(segment)}`
                );
            })
            .join("\n");

    return output;
}


// ===============================
// PLAYLIST
// ===============================

app.get(
    "/api/live/tv1/index.m3u8",
    async (req, res) => {

        try {

            let sessionId =
                String(
                    req.query.session || ""
                );

            let session =
                sessionId
                    ? getTv1Session(
                        sessionId
                    )
                    : null;


            /*
             * اولین درخواست
             */

            if (!session) {

                sessionId =
                    createTv1Session();

                session =
                    getTv1Session(
                        sessionId
                    );

                if (!session) {

                    throw new Error(
                        "Failed to create TV1 session"
                    );
                }
            }


            /*
             * اگر frontend بعد از 451
             * refresh خواسته، session را
             * نگه می‌داریم.
             *
             * Relay ایران در درخواست بعدی
             * origin جدید را انتخاب می‌کند.
             */

            if (
                session.refreshRequested
            ) {

                console.log(
                    "🔄 TV1 relay refresh requested"
                );

                session.refreshRequested =
                    false;
            }


            const playlist =
                await buildTv1Playlist(
                    sessionId
                );


            res.setHeader(
                "Content-Type",
                "application/vnd.apple.mpegurl"
            );

            res.setHeader(
                "Cache-Control",
                "no-store, no-cache, must-revalidate"
            );

            res.setHeader(
                "Access-Control-Allow-Origin",
                "https://www.alanbin.com"
            );

            res.setHeader(
                "X-TV1-Session",
                sessionId
            );

            res.setHeader(
                "Access-Control-Expose-Headers",
                "X-TV1-Session"
            );

            res.send(
                playlist
            );

        } catch (err) {

            console.error(
                "❌ TV1 PLAYLIST ERROR:",
                err
            );

            res.status(502).json({
                message:
                    "خطا در دریافت پخش زنده شبکه ۱"
            });
        }
    }
);


// ===============================
// SEGMENTS
// ===============================

app.get(
    "/api/live/tv1/segment/:sessionId/:segment",
    async (req, res) => {

        try {

            const sessionId =
                String(
                    req.params.sessionId
                );

            const segment =
                String(
                    req.params.segment
                );

            const session =
                getTv1Session(
                    sessionId
                );

            if (!session) {

                return res
                    .status(410)
                    .json({
                        message:
                            "Live session expired"
                    });
            }


            /*
             * Express مقدار route parameter
             * را decode می‌کند.
             */

            if (
                segment.includes("/") ||
                segment.includes("\\") ||
                segment.includes("..") ||
                !segment.endsWith(".ts")
            ) {

                return res
                    .status(400)
                    .json({
                        message:
                            "Segment نامعتبر است"
                    });
            }


            const relaySegmentUrl =
                `${TV1_RELAY_URL}` +
                `/tv1/segment/` +
                `${encodeURIComponent(segment)}`;


            console.log(
                "🎬 TV1 relay segment:",
                segment.slice(0, 30)
            );


            const response =
                await fetch(
                    relaySegmentUrl,
                    {
                        cache: "no-store",
                    }
                );


            if (!response.ok) {

                console.log(
                    "⚠️ Iran relay TV1 segment failed:",
                    response.status,
                    "session:",
                    sessionId
                );


                /*
                 * اگر Relay ایران 451 داد،
                 * playlist بعدی باعث می‌شود
                 * Relay دوباره origin را resolve کند.
                 */

                if (
                    response.status === 451
                ) {

                    session.refreshRequested =
                        true;

                    console.log(
                        "🔄 TV1 relay failover requested"
                    );
                }


                return res
                    .status(response.status)
                    .end();
            }


            if (!response.body) {

                return res
                    .status(502)
                    .end();
            }


            res.setHeader(
                "Content-Type",
                "video/mp2t"
            );

            res.setHeader(
                "Cache-Control",
                "no-store"
            );

            res.setHeader(
                "Access-Control-Allow-Origin",
                "https://www.alanbin.com"
            );


            if (
                response.headers.has(
                    "content-length"
                )
            ) {

                res.setHeader(
                    "Content-Length",
                    response.headers.get(
                        "content-length"
                    )!
                );
            }


            Readable
                .fromWeb(
                    response.body as any
                )
                .pipe(res);

        } catch (err) {

            console.error(
                "❌ TV1 SEGMENT ERROR:",
                err
            );

            if (!res.headersSent) {

                res
                    .status(502)
                    .end();
            }
        }
    }
);


// ===============================
// LIVE TV3 STREAM
// ===============================

const TV3_RELAY_URL =
    process.env.TV3_RELAY_URL ||
    "http://10.79.0.1:8789";


// ===============================
// BUILD PLAYLIST
// ===============================

async function buildTv3Playlist() {

    const playlistUrl =
        `${TV3_RELAY_URL}/tv3/index.m3u8`;

    const response =
        await fetch(
            playlistUrl,
            {
                cache: "no-store",
            }
        );

    if (!response.ok) {

        throw new Error(
            `Iran relay TV3 playlist failed: ${response.status}`
        );
    }

    const playlist =
        await response.text();

    const lines =
        playlist.split("\n");

    const segments: string[] = [];

    for (
        let i = 0;
        i < lines.length;
        i++
    ) {

        const line =
            lines[i].trim();

        if (
            line.startsWith("#EXTINF:")
        ) {

            const segment =
                lines[i + 1]?.trim();

            if (
                segment &&
                !segment.startsWith("#")
            ) {

                segments.push(
                    `${line}\n${segment}`
                );
            }
        }
    }

    const lastSegments =
        segments.slice(-10);

    if (!lastSegments.length) {

        throw new Error(
            "No TV3 live segments found"
        );
    }

    const sourceMediaSequence =
        Number(
            lines
                .find(line =>
                    line.startsWith("#EXT-X-MEDIA-SEQUENCE:")
                )
                ?.split(":")[1]
        );

    const droppedSegments =
        segments.length -
        lastSegments.length;

    const mediaSequence =
        Number.isFinite(sourceMediaSequence)
            ? sourceMediaSequence + droppedSegments
            : 0;

    const header =
        lines.filter(
            line =>
                line.startsWith("#EXTM3U") ||
                line.startsWith("#EXT-X-VERSION") ||
                line.startsWith("#EXT-X-TARGETDURATION")
        );

    let output = [
        ...header,
        `#EXT-X-MEDIA-SEQUENCE:${mediaSequence}`,
        ...lastSegments,
    ].join("\n");


    // تبدیل مسیر سگمنت Relay ایران
    // به مسیر عمومی AlanBin

    output =
        output
            .split("\n")
            .map(line => {

                const trimmed =
                    line.trim();

                if (
                    !trimmed ||
                    trimmed.startsWith("#")
                ) {
                    return line;
                }

                if (
                    !trimmed.startsWith(
                        "/tv3/segment/"
                    )
                ) {
                    return line;
                }

                const segment =
                    trimmed.replace(
                        "/tv3/segment/",
                        ""
                    );

                return (
                    `/api/live/tv3/segment/` +
                    `${encodeURIComponent(segment)}`
                );
            })
            .join("\n");

    return output;
}


// ===============================
// PLAYLIST
// ===============================

app.get(
    "/api/live/tv3/index.m3u8",
    checkSubscription,
    async (req, res) => {

        try {

            const playlist =
                await buildTv3Playlist();

            res.setHeader(
                "Content-Type",
                "application/vnd.apple.mpegurl"
            );

            res.setHeader(
                "Cache-Control",
                "no-store, no-cache, must-revalidate"
            );

            res.setHeader(
                "Access-Control-Allow-Origin",
                "https://www.alanbin.com"
            );

            res.send(
                playlist
            );

        } catch (err) {

            console.error(
                "❌ TV3 PLAYLIST ERROR:",
                err
            );

            res.status(502).json({
                message:
                    "خطا در دریافت پخش زنده شبکه ۳"
            });
        }
    }
);


// ===============================
// SEGMENTS
// ===============================

app.get(
    "/api/live/tv3/segment/:segment",
    async (req, res) => {

        try {

            const segment =
                String(
                    req.params.segment
                );

            if (
                segment.includes("/") ||
                segment.includes("\\") ||
                segment.includes("..") ||
                !segment.endsWith(".ts")
            ) {

                return res
                    .status(400)
                    .json({
                        message:
                            "Segment نامعتبر است"
                    });
            }

            const relaySegmentUrl =
                `${TV3_RELAY_URL}` +
                `/tv3/segment/` +
                `${encodeURIComponent(segment)}`;

            console.log(
                "🎬 TV3 relay segment:",
                segment.slice(0, 30)
            );

            const response =
                await fetch(
                    relaySegmentUrl,
                    {
                        cache: "no-store",
                    }
                );

            if (!response.ok) {

                console.log(
                    "⚠️ Iran relay TV3 segment failed:",
                    response.status
                );

                return res
                    .status(response.status)
                    .end();
            }

            if (!response.body) {

                return res
                    .status(502)
                    .end();
            }

            res.setHeader(
                "Content-Type",
                "video/mp2t"
            );

            res.setHeader(
                "Cache-Control",
                "no-store, no-cache, must-revalidate"
            );

            res.setHeader(
                "Access-Control-Allow-Origin",
                "https://www.alanbin.com"
            );

            Readable
                .fromWeb(response.body as any)
                .pipe(res);

        } catch (err) {

            console.error(
                "❌ TV3 SEGMENT ERROR:",
                err
            );

            if (!res.headersSent) {

                res
                    .status(502)
                    .end();
            }
        }
    }
);





// ===============================
// LIVE IRINN STREAM
// ===============================

const IRINN_RELAY_URL =
    process.env.IRINN_RELAY_URL ||
    "http://10.79.0.1:8790";


// ===============================
// BUILD PLAYLIST
// ===============================

async function buildIrinnPlaylist() {

    const playlistUrl =
        `${IRINN_RELAY_URL}/irinn/index.m3u8`;

    const response =
        await fetch(
            playlistUrl,
            {
                cache: "no-store",
            }
        );

    if (!response.ok) {

        throw new Error(
            `Iran relay IRINN playlist failed: ${response.status}`
        );
    }

    const playlist =
        await response.text();

    const lines =
        playlist.split("\n");

    const segments: string[] = [];

    for (
        let i = 0;
        i < lines.length;
        i++
    ) {

        const line =
            lines[i].trim();

        if (
            line.startsWith("#EXTINF:")
        ) {

            const segment =
                lines[i + 1]?.trim();

            if (
                segment &&
                !segment.startsWith("#")
            ) {

                segments.push(
                    `${line}\n${segment}`
                );
            }
        }
    }

    const lastSegments =
        segments.slice(-10);

    if (!lastSegments.length) {

        throw new Error(
            "No IRINN live segments found"
        );
    }

    const sourceMediaSequence =
        Number(
            lines
                .find(line =>
                    line.startsWith("#EXT-X-MEDIA-SEQUENCE:")
                )
                ?.split(":")[1]
        );

    const droppedSegments =
        segments.length -
        lastSegments.length;

    const mediaSequence =
        Number.isFinite(sourceMediaSequence)
            ? sourceMediaSequence + droppedSegments
            : 0;

    const header =
        lines.filter(
            line =>
                line.startsWith("#EXTM3U") ||
                line.startsWith("#EXT-X-VERSION") ||
                line.startsWith("#EXT-X-TARGETDURATION")
        );

    let output = [
        ...header,
        `#EXT-X-MEDIA-SEQUENCE:${mediaSequence}`,
        ...lastSegments,
    ].join("\n");


    // تبدیل مسیر سگمنت Relay ایران
    // به مسیر عمومی AlanBin

    output =
        output
            .split("\n")
            .map(line => {

                const trimmed =
                    line.trim();

                if (
                    !trimmed ||
                    trimmed.startsWith("#")
                ) {
                    return line;
                }

                if (
                    !trimmed.startsWith(
                        "/irinn/segment/"
                    )
                ) {
                    return line;
                }

                const segment =
                    trimmed.replace(
                        "/irinn/segment/",
                        ""
                    );

                return (
                    `/api/live/irinn/segment/` +
                    `${encodeURIComponent(segment)}`
                );
            })
            .join("\n");

    return output;
}


// ===============================
// PLAYLIST
// ===============================

app.get(
    "/api/live/irinn/index.m3u8",
    checkSubscription,
    async (req, res) => {
        try {

            const playlist =
                await buildIrinnPlaylist();

            res.setHeader(
                "Content-Type",
                "application/vnd.apple.mpegurl"
            );

            res.setHeader(
                "Cache-Control",
                "no-store, no-cache, must-revalidate"
            );

            res.setHeader(
                "Access-Control-Allow-Origin",
                "https://www.alanbin.com"
            );

            res.send(
                playlist
            );

        } catch (err) {

            console.error(
                "❌ IRINN PLAYLIST ERROR:",
                err
            );

            res.status(502).json({
                message:
                    "خطا در دریافت پخش زنده ایرین"
            });
        }
    }
);


// ===============================
// SEGMENTS
// ===============================

app.get(
    "/api/live/irinn/segment/:segment",
    async (req, res) => {

        try {

            const segment =
                String(
                    req.params.segment
                );

            if (
                segment.includes("/") ||
                segment.includes("\\") ||
                segment.includes("..") ||
                !segment.endsWith(".ts")
            ) {

                return res
                    .status(400)
                    .json({
                        message:
                            "Segment نامعتبر است"
                    });
            }

            const relaySegmentUrl =
                `${IRINN_RELAY_URL}` +
                `/irinn/segment/` +
                `${encodeURIComponent(segment)}`;

            console.log(
                "🎬 IRINN relay segment:",
                segment.slice(0, 30)
            );

            const response =
                await fetch(
                    relaySegmentUrl,
                    {
                        cache: "no-store",
                    }
                );

            if (!response.ok) {

                console.log(
                    "⚠️ Iran relay IRINN segment failed:",
                    response.status
                );

                return res
                    .status(response.status)
                    .end();
            }

            if (!response.body) {

                return res
                    .status(502)
                    .end();
            }

            res.setHeader(
                "Content-Type",
                "video/mp2t"
            );

            res.setHeader(
                "Cache-Control",
                "no-store, no-cache, must-revalidate"
            );

            res.setHeader(
                "Access-Control-Allow-Origin",
                "https://www.alanbin.com"
            );

            Readable
                .fromWeb(response.body as any)
                .pipe(res);

        } catch (err) {

            console.error(
                "❌ IRINN SEGMENT ERROR:",
                err
            );

            if (!res.headersSent) {

                res
                    .status(502)
                    .end();
            }
        }
    }
);











const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is missing");
}



mongoose.connect(MONGODB_URI)
    .then(async () => {
        console.log("✅ Mongo connected");

        if (!mongoose.connection.db) {
            throw new Error("DB undefined");
        }

        try {
            const [m, s] = await Promise.all([ensureSlugs(Movie), ensureSlugs(Series)]);
            if (m || s) console.log(`slugs added: ${m} movies, ${s} series`);
        } catch (e) {
            console.error("ensureSlugs failed:", e);
        }


    })
    .catch((err) => {
        console.error("❌ Mongo connection failed:");
        console.error(err);
    });
//helper 

export function parseEpisodeFilename(filename: string) {
    const match = filename.match(/S(\d+)E(\d+)/i);

    if (!match) {
        return null;
    }

    return {
        seasonNumber: Number(match[1]),
        episodeNumber: Number(match[2]),
        title: `قسمت ${Number(match[2])} `,
    };
}









// --- API مربوط به یوزرها ---
//admin API
// 1. دریافت همه یوزرها
app.get('/api/admin/users',
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const users = await User.find().select('-password');

            res.json(users);
        } catch (err) {
            res.status(500).json({ message: 'خطا در دریافت یوزرها' });
        }
    });
// 2. اضافه کردن یوزر جدید
app.post('/api/admin/users',
    checkSubscription,
    adminMiddleware, async (req, res) => {
        try {

            const hashedPassword = await bcrypt.hash(req.body.password, 10);

            const newUser = new User({
                ...req.body,
                password: hashedPassword
            });

            const savedUser = await newUser.save();

            res.status(201).json(savedUser);

        } catch (err) {
            if (err instanceof Error) {
                res.status(400).json({
                    message: err.message
                });
            } else {
                res.status(400).json({
                    message: "Unknown error"
                });
            }
        }
    });
// 3. حذف یوزر
app.delete('/api/admin/users/:id',
    checkSubscription,
    adminMiddleware, async (req, res) => {
        try {
            await User.findByIdAndDelete(req.params.id);
            res.json({ message: 'یوزر با موفقیت حذف شد' });
        } catch (err) {
            res.status(500).json({ message: 'خطا در حذف یوزر' });
        }
    });
//ادیت یوزر
app.put(
    "/api/admin/users/:id",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const { id } = req.params;
            const updateData = { ...req.body };

            const passwordChanged = typeof updateData.password === "string" && !!updateData.password.trim();
            if (passwordChanged) {
                updateData.password = await bcrypt.hash(updateData.password, 10);
            } else {
                delete updateData.password;
            }

            // فیلدهایی که نباید از فرانت تغییر کنند
            // (role از این لیست حذف شد)
            delete updateData._id;
            delete updateData.__v;
            delete updateData.signUpDate;
            delete updateData.tokenVersion;
            delete updateData.resetPasswordTokenHash;
            delete updateData.resetPasswordExpires;

            // new password => log the user out everywhere
            if (passwordChanged) {
                updateData.$inc = { tokenVersion: 1 };
            }

            // فقط مقادیر مجاز برای نقش
            if (updateData.role !== undefined && !["user", "admin"].includes(updateData.role)) {
                return res.status(400).json({ message: "نقش نامعتبر است" });
            }

            // جلوگیری از اینکه ادمین نقش خودش رو بگیره و سیستم بدون ادمین بمونه
            if (updateData.role === "user" && req.user?._id?.toString() === id) {
                return res.status(400).json({ message: "نمی‌تونی نقش خودت رو تغییر بدی" });
            }

            const updatedUser = await User.findByIdAndUpdate(id, updateData, {
                new: true,
                runValidators: true,
            });

            if (!updatedUser) {
                return res.status(404).json({ message: "کاربر یافت نشد" });
            }

            const { password, ...safeUser } = updatedUser.toObject();
            res.json(safeUser);
        } catch (err) {
            console.error("admin update user error:", err);
            res.status(500).json({ message: "خطا در بروزرسانی" });
        }
    }
);
// 2. اضافه کردن فیلم جدید
app.post(
    "/api/admin/movies",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const {
                storageFilename,
                videoUrl,
                ...movieData
            } = req.body;

            let finalVideoUrl = videoUrl;

            /*
             * فیلمی که از Storage انتخاب شده
             */
            if (storageFilename) {
                if (typeof storageFilename !== "string") {
                    return res.status(400).json({
                        message: "نام فایل Storage نامعتبر است"
                    });
                }

                if (
                    storageFilename.includes("/") ||
                    storageFilename.includes("\\") ||
                    storageFilename.includes("..")
                ) {
                    return res.status(400).json({
                        message: "نام فایل Storage نامعتبر است"
                    });
                }

                const extension = path
                    .extname(storageFilename)
                    .toLowerCase();

                if (extension !== ".mkv" && extension !== ".mp4") {
                    return res.status(400).json({
                        message: "فرمت فایل پشتیبانی نمی‌شود"
                    });
                }

                const moviesPath = "/mnt/alanbin/movies";

                const files = await fs.promises.readdir(
                    moviesPath,
                    { withFileTypes: true }
                );

                /*
                 * فایل واقعی را پیدا می‌کنیم
                 * بدون حساسیت به بزرگ/کوچک بودن حروف
                 */
                const actualFilename = files
                    .filter(file => file.isFile())
                    .map(file => file.name)
                    .find(
                        name =>
                            name.toLowerCase() ===
                            storageFilename.toLowerCase()
                    );

                if (!actualFilename) {
                    return res.status(404).json({
                        message: "فایل در Storage پیدا نشد"
                    });
                }

                const actualExtension = path
                    .extname(actualFilename)
                    .toLowerCase();

                /*
                 * اگر MP4 است، مستقیماً استفاده می‌کنیم
                 */
                if (actualExtension === ".mp4") {
                    finalVideoUrl = `/videos/${actualFilename}`;
                }

                /*
                 * اگر MKV است:
                 * اول بررسی می‌کنیم MP4 هم‌نام وجود دارد یا نه
                 */
                else if (actualExtension === ".mkv") {
                    const baseName = path.basename(
                        actualFilename,
                        path.extname(actualFilename)
                    );

                    const mp4Filename = files
                        .filter(file => file.isFile())
                        .map(file => file.name)
                        .find(
                            name =>
                                path.extname(name).toLowerCase() === ".mp4" &&
                                path.basename(
                                    name,
                                    path.extname(name)
                                ).toLowerCase() ===
                                baseName.toLowerCase()
                        );

                    /*
                     * MP4 از قبل وجود دارد
                     */
                    if (mp4Filename) {
                        console.log(
                            "✅ Existing MP4 found:",
                            mp4Filename
                        );

                        finalVideoUrl =
                            `/videos/${mp4Filename}`;
                    }

                    /*
                     * MP4 وجود ندارد → تبدیل MKV
                     */
                    else {
                        const outputFilename =
                            `${baseName}.mp4`;

                        const inputPath = path.join(
                            moviesPath,
                            actualFilename
                        );

                        const outputPath = path.join(
                            moviesPath,
                            outputFilename
                        );

                        console.log(
                            "🎬 Converting MKV:",
                            actualFilename
                        );

                        await execFileAsync("ffmpeg", [
                            "-i",
                            inputPath,

                            "-map",
                            "0:v:0",

                            "-map",
                            "0:a:0?",

                            "-c:v",
                            "copy",

                            "-c:a",
                            "aac",

                            "-b:a",
                            "192k",

                            "-movflags",
                            "+faststart",

                            "-y",
                            outputPath
                        ]);

                        console.log(
                            "✅ Conversion finished:",
                            outputFilename
                        );

                        finalVideoUrl =
                            `/videos/${outputFilename}`;
                    }
                }
            }

            /*
             * اگر از Storage نیامده، باید videoUrl داشته باشیم
             */
            if (!finalVideoUrl) {
                return res.status(400).json({
                    message: "آدرس ویدیو مشخص نشده است"
                });
            }

            /*
             * جلوگیری از ثبت دوباره همان فیلم
             */
            const existingMovie = await Movie.findOne({
                videoUrl: finalVideoUrl
            });

            if (existingMovie) {
                return res.status(409).json({
                    message: "این فیلم قبلاً به سایت اضافه شده است"
                });
            }

            /*
             * ثبت نهایی فیلم
             */
            const newMovie = new Movie({
                ...movieData,
                videoUrl: finalVideoUrl
            });

            const savedMovie = await newMovie.save();

            res.status(201).json(savedMovie);

        } catch (err: any) {
            console.error("ADMIN CREATE MOVIE ERROR:", err);

            res.status(500).json({
                message:
                    err.message ||
                    "خطا در ثبت فیلم"
            });
        }
    }
);
// 3. حذف فیلم
app.delete('/api/admin/movies/:id',
    checkSubscription,
    adminMiddleware, async (req, res) => {
        try {
            await Movie.findByIdAndDelete(req.params.id);
            res.json({ message: 'فیلم با موفقیت حذف شد' });
        } catch (err) {
            res.status(500).json({ message: 'خطا در حذف فیلم' });
        }
    });
//ادیت فیلم 
app.put('/api/admin/movies/:id',
    checkSubscription,
    adminMiddleware, async (req, res) => {
        try {
            const updatedMovie = await Movie.findByIdAndUpdate(
                req.params.id,
                req.body,
                {
                    new: true, // نسخه آپدیت شده رو برگردون
                    runValidators: true
                }
            );

            if (!updatedMovie) {
                return res.status(404).json({
                    message: 'فیلم پیدا نشد'
                });
            }

            res.status(200).json(updatedMovie);

        } catch (err: any) {
            res.status(500).json({
                message: err.message || 'خطا در بروزرسانی فیلم'
            });
        }
    });
app.get("/api/admin/movies",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const movies = await Movie.find().sort({ _id: -1 })

            res.status(200).json({
                success: true,
                movies,
            });
        } catch (err) {
            console.error(err);

            res.status(500).json({
                success: false,
                message: "خطا در دریافت فیلم‌ها",
            });
        }
    }
);
app.get(
    "/api/admin/storage/movies",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const moviesPath = "/mnt/alanbin/movies";

            const files = await fs.promises.readdir(
                moviesPath,
                { withFileTypes: true }
            );

            const videoFiles = files
                .filter(
                    file =>
                        file.isFile() &&
                        (
                            file.name
                                .toLowerCase()
                                .endsWith(".mp4") ||
                            file.name
                                .toLowerCase()
                                .endsWith(".mkv")
                        )
                )
                .map(file => file.name);

            /*
             * فیلم‌هایی که قبلاً در سایت ثبت شده‌اند
             *
             * فقط basename را نگه می‌داریم:
             *
             * /videos/atashbas.mp4
             *             ↓
             * atashbas
             */
            const movies = await Movie.find()
                .select("videoUrl title");

            const importedMovies = new Set(
                movies
                    .map(movie => movie.videoUrl)
                    .filter(Boolean)
                    .map(videoUrl => {
                        const filename = videoUrl
                            .replace(/^\/videos\//i, "");

                        return path
                            .basename(
                                filename,
                                path.extname(filename)
                            )
                            .toLowerCase();
                    })
            );

            /*
             * گروه‌بندی MP4 و MKV بر اساس basename
             */
            const groupedMovies = new Map<
                string,
                {
                    filename: string;
                    hasMkv: boolean;
                    hasMp4: boolean;
                }
            >();

            for (const filename of videoFiles) {
                const ext = path
                    .extname(filename)
                    .toLowerCase();

                const baseName = path
                    .basename(
                        filename,
                        path.extname(filename)
                    );

                const key = baseName.toLowerCase();

                const existing = groupedMovies.get(key);

                if (!existing) {
                    groupedMovies.set(key, {
                        /*
                         * اگر MKV باشد آن را برای نمایش انتخاب می‌کنیم
                         */
                        filename,
                        hasMkv: ext === ".mkv",
                        hasMp4: ext === ".mp4"
                    });
                } else {
                    if (ext === ".mkv") {
                        existing.hasMkv = true;
                        existing.filename = filename;
                    }

                    if (ext === ".mp4") {
                        existing.hasMp4 = true;
                    }
                }
            }

            /*
             * تبدیل Map به خروجی نهایی
             */
            const result = Array.from(
                groupedMovies.entries()
            ).map(([key, movie]) => ({
                filename: movie.filename,
                imported: importedMovies.has(key)
            }));

            res.json({
                success: true,
                totalFiles: result.length,
                newFiles: result.filter(
                    movie => !movie.imported
                ).length,
                movies: result
            });

        } catch (err) {
            console.error(
                "STORAGE SCAN ERROR:",
                err
            );

            res.status(500).json({
                success: false,
                message: "خطا در بررسی Storage"
            });
        }
    }
);
app.get(
    "/api/admin/storage/series",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const seriesDir = "/mnt/alanbin/series";

            const entries = await fs.promises.readdir(seriesDir, {
                withFileTypes: true,
            });


            const series = [];

            for (const entry of entries) {
                if (!entry.isDirectory()) continue;

                const seriesPath = path.join(seriesDir, entry.name);
                const files = await fs.promises.readdir(seriesPath);

                const videoFiles = files.filter((file) =>
                    [".mp4", ".mkv"].includes(
                        path.extname(file).toLowerCase()
                    )
                );

                const groupedVideos = new Map<
                    string,
                    { mp4?: string; mkv?: string }
                >();

                for (const filename of videoFiles) {
                    const ext = path.extname(filename).toLowerCase();

                    const baseName = path.basename(
                        filename,
                        path.extname(filename)
                    );

                    const key = baseName.toLowerCase();
                    const existing = groupedVideos.get(key);

                    if (!existing) {
                        groupedVideos.set(key, {
                            [ext === ".mp4" ? "mp4" : "mkv"]: filename,
                        });
                    } else {
                        if (ext === ".mp4") existing.mp4 = filename;
                        if (ext === ".mkv") existing.mkv = filename;
                    }
                }

                // اولویت با MP4 است؛ در غیر این صورت MKV
                const videos = Array.from(groupedVideos.values()).map(
                    (video) => video.mp4 || video.mkv!
                );

                // سریال موجود در دیتابیس را پیدا کن
                const normalizedName = entry.name.trim().toLowerCase();

                const dbSeries = await Series.find({
                    $or: [
                        { title: new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
                        { aliases: new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
                    ],
                }).select("_id");

                // اگر سریال هنوز ثبت نشده، همه فایل‌ها را نگه دار
                if (dbSeries.length === 0) {
                    series.push({
                        name: entry.name,
                        path: entry.name,
                        files: videos,
                    });
                    continue;
                }

                const seriesIds = dbSeries.map((item) => item._id);

                // قسمت‌های ثبت‌شده این سریال‌ها
                const existingEpisodes = await Episode.find({
                    seriesId: { $in: seriesIds },
                }).select("seasonNumber episodeNumber");

                const existingKeys = new Set(
                    existingEpisodes.map(
                        (ep) => `${ep.seasonNumber}-${ep.episodeNumber}`
                    )
                );

                // فقط قسمت‌های ثبت‌نشده را نمایش بده
                const newVideos = videos.filter((filename) => {
                    const parsed = parseEpisodeFilename(filename);

                    // نام فایل نامعتبر را مخفی نکن تا قابل بررسی باشد
                    if (!parsed) return true;

                    const key = `${parsed.seasonNumber}-${parsed.episodeNumber}`;
                    console.log({
                        filename,
                        parsed,
                        key,
                        isAlreadyRegistered: existingKeys.has(key),
                    });
                    return !existingKeys.has(key);
                });

                // اگر همه قسمت‌ها قبلاً ثبت شده‌اند، خود سریال را هم نمایش نده
                if (newVideos.length === 0) continue;

                series.push({
                    name: entry.name,
                    path: entry.name,
                    files: newVideos,
                });
            }


            res.json({
                success: true,
                series,
            });
        } catch (err: any) {
            console.error(
                "GET SERIES STORAGE ERROR:",
                err
            );

            res.status(500).json({
                success: false,
                message:
                    err.message ||
                    "خطا در دریافت سریال‌های Storage",
            });
        }
    }
);



app.get(
    "/api/admin/storage/series",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            console.log("SECOND SERIES STORAGE HANDLER HIT");
            const seriesDir = "/mnt/alanbin/series";

            const entries = await fs.promises.readdir(seriesDir, {
                withFileTypes: true,
            });

            const series = [];

            for (const entry of entries) {
                if (!entry.isDirectory()) continue;

                const seriesPath = path.join(seriesDir, entry.name);

                const files = await fs.promises.readdir(seriesPath);

                const videos = files.filter((file) =>
                    [".mp4", ".mkv"].includes(
                        path.extname(file).toLowerCase()
                    )
                );

                series.push({
                    name: entry.name,
                    path: entry.name,
                    files: videos,
                });
            }

            res.json({
                series,
            });
        } catch (err: any) {
            console.error("GET SERIES STORAGE ERROR:", err);

            res.status(500).json({
                success: false,
                message: err.message || "خطا در دریافت سریال‌های Storage",
            });
        }
    }
);






app.post(
    "/api/admin/storage/convert",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const { filename } = req.body;

            if (!filename || typeof filename !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "نام فایل ارسال نشده است"
                });
            }

            if (
                filename.includes("/") ||
                filename.includes("\\") ||
                filename.includes("..") ||
                !filename.toLowerCase().endsWith(".mkv")
            ) {
                return res.status(400).json({
                    success: false,
                    message: "فایل MKV نامعتبر است"
                });
            }

            const inputPath = path.join(
                "/mnt/alanbin/movies",
                filename
            );

            const outputFilename =
                path.basename(filename, path.extname(filename)) + ".mp4";

            const outputPath = path.join(
                "/mnt/alanbin/movies",
                outputFilename
            );

            // بررسی وجود فایل اصلی
            await fs.promises.access(inputPath);

            // اگر قبلاً تبدیل شده، دوباره تبدیل نکن
            try {
                await fs.promises.access(outputPath);

                return res.json({
                    success: true,
                    message: "نسخه MP4 قبلاً وجود دارد",
                    filename: outputFilename,
                    videoUrl: `/videos/${outputFilename}`
                });

            } catch {
                // فایل MP4 وجود ندارد؛ ادامه می‌دهیم
            }

            console.log("🎬 Starting MKV conversion:", filename);

            await execFileAsync("ffmpeg", [
                "-i",
                inputPath,

                "-map",
                "0:v:0",
                "-map",
                "0:a:0",

                // ویدئو H.264 را دوباره encode نمی‌کنیم
                "-c:v",
                "copy",

                // تبدیل صدا به AAC
                "-c:a",
                "aac",
                "-b:a",
                "192k",

                // MP4
                "-movflags",
                "+faststart",

                "-y",
                outputPath
            ]);

            console.log("✅ MKV conversion finished:", outputFilename);

            res.json({
                success: true,
                message: "فیلم با موفقیت به فرمت Web تبدیل شد",
                filename: outputFilename,
                videoUrl: `/videos/${outputFilename}`
            });

        } catch (err: any) {
            console.error("❌ MKV CONVERSION ERROR:", err);

            res.status(500).json({
                success: false,
                message: err.message || "خطا در تبدیل فیلم"
            });
        }
    }
);
app.post(
    "/api/admin/storage/upload-poster",
    checkSubscription,
    adminMiddleware,
    posterUpload.single("poster"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "فایل پوستر ارسال نشده است"
                });
            }

            res.status(201).json({
                success: true,
                message: "پوستر با موفقیت در Storage آپلود شد",
                filename: req.file.filename,
                size: req.file.size,
                posterUrl: `/posters/${req.file.filename}`
            });

        } catch (err: any) {
            console.error("POSTER UPLOAD ERROR:", err);

            res.status(500).json({
                success: false,
                message:
                    err.message ||
                    "خطا در آپلود پوستر"
            });
        }
    }
);
// --- API مربوط به فیلم‌ها ---

// 1. دریافت همه فیلم‌ها

const genreMap: Record<string, string> = {
    Comedy: "کمدی",
    Drama: "درام",
    Action: "اکشن",
    Crime: "جنایی",
    Romance: "عاشقانه",
    Family: "خانوادگی",
    Horror: "ترسناک",
    Thriller: "هیجان‌انگیز",
    Mystery: "معمایی",
    ScienceFiction: "علمی تخیلی",
    Adventure: "ماجراجویی",
    Fantasy: "فانتزی",
    History: "تاریخی",
    Documentary: "مستند",
    Musical: "موزیکال",
    Sport: "ورزشی",
    Animation: "انیمیشن",
    War: "جنگی",
    Biography: "زندگی‌نامه‌ای",
    Political: "سیاسی",
    Disaster: "فاجعه",
    Social: "اجتماعی",
    Psychological: "روان‌شناختی",
    Melodrama: "ملودرام",
    Kids: "کودک و نوجوان",
};

const productMap: Record<string, string> = {
    IR: "ایرانی",
};
app.get('/api/movies', async (req, res) => {
    const escapeRegex = (text: string) => {
        return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    };
    try {
        // ---------- Filter ----------
        // ---------- Filter ----------
        const query: any = {};

        if (req.query.genre) {
            const genre = String(req.query.genre);
            query.genre = genreMap[genre] || genre;
        }

        if (req.query.product) {
            const product = String(req.query.product);
            query.product = productMap[product] || product;
        }

        if (req.query.topWeek) {
            query.topWeek = req.query.topWeek === "true";
        }

        if (req.query.rating) {
            query.rating = {
                $gte: Number(req.query.rating)
            };
        }

        if (req.query.search) {
            const search = escapeRegex(String(req.query.search));

            query.$or = [
                {
                    title: {
                        $regex: search,
                        $options: "i",
                    },
                },
                {
                    description: {
                        $regex: search,
                        $options: "i",
                    },
                },
                {
                    aliases: {
                        $regex: search,
                        $options: "i",
                    },
                },
            ];
        }
        // پس بخش Filter میشه:
        // ---------- Sort ----------
        let sort: any = {};

        switch (req.query.sort) {
            case "newest":
                sort.year = -1;
                break;

            case "oldest":
                sort.year = 1;
                break;

            case "highRating":
                sort.rating = -1;
                break;

            case "lowRating":
                sort.rating = 1;
                break;

            default:
                sort.year = -1;
        }

        // ---------- Pagination ----------
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;

        const totalMovies = await Movie.countDocuments(query);





        const totalPages = Math.max(1, Math.ceil(totalMovies / limit));
        const movies = await Movie.find(query)
            .sort({
                ...sort,
                _id: -1
            })
            .skip((page - 1) * limit)
            .limit(limit);

        console.log(
            "PAGINATION DEBUG:",
            movies.map(m => ({
                title: m.title,
                year: m.year,
                id: m._id.toString()
            }))
        );


        res.json({
            movies,
            currentPage: page,
            totalPages,
            totalMovies
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            message: "خطا در دریافت فیلم‌ها"
        });
    }
});
app.get('/api/search', async (req, res) => {
    const escapeRegex = (text: string) => {
        return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    };

    try {
        const search = String(req.query.search || "").trim();

        if (!search) {
            return res.json({
                results: []
            });
        }

        const regex = escapeRegex(search);

        const searchQuery = {
            $or: [
                {
                    title: {
                        $regex: regex,
                        $options: "i",
                    },
                },
                {
                    description: {
                        $regex: regex,
                        $options: "i",
                    },
                },
                {
                    aliases: {
                        $regex: regex,
                        $options: "i",
                    },
                },
            ],
        };

        const [movies, series] = await Promise.all([
            Movie.find(searchQuery)
                .sort({ year: -1 }),

            Series.find(searchQuery)
                .sort({ year: -1 }),
        ]);

        const results = [
            ...movies.map((movie) => ({
                ...movie.toObject(),
                type: "movie",
            })),

            ...series.map((series) => ({
                ...series.toObject(),
                type: "series",
            })),
        ];

        res.json({
            results,
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            message: "خطا در جستجو",
        });
    }
});
//serial
app.post(
    "/api/admin/series",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const newSeries = new Series(req.body);

            const savedSeries = await newSeries.save();

            res.status(201).json({
                success: true,
                message: "سریال با موفقیت اضافه شد",
                series: savedSeries,
            });
        } catch (err: any) {
            console.error("ADMIN CREATE SERIES ERROR:", err);

            res.status(500).json({
                success: false,
                message: err.message || "خطا در ثبت سریال",
            });
        }
    }
);

// episod
app.post(
    "/api/admin/series/:seriesId/episodes",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const seriesId = String(req.params.seriesId);

            if (!mongoose.Types.ObjectId.isValid(seriesId)) {
                return res.status(400).json({
                    success: false,
                    message: "شناسه سریال نامعتبر است",
                });
            }

            const series = await Series.findById(seriesId);

            if (!series) {
                return res.status(404).json({
                    success: false,
                    message: "سریال پیدا نشد",
                });
            }

            const {
                seasonNumber = 1,
                episodeNumber,
                title,
                videoUrl,
                duration,
            } = req.body;

            if (!episodeNumber || !title || !videoUrl) {
                return res.status(400).json({
                    success: false,
                    message: "شماره قسمت، عنوان و آدرس ویدیو الزامی است",
                });
            }

            const existingEpisode = await Episode.findOne({
                seriesId,
                seasonNumber,
                episodeNumber,
            });

            if (existingEpisode) {
                return res.status(409).json({
                    success: false,
                    message: "این قسمت قبلاً ثبت شده است",
                });
            }

            const episode = new Episode({
                seriesId,
                seasonNumber,
                episodeNumber,
                title,
                videoUrl,
                duration,
            });

            const savedEpisode = await episode.save();

            res.status(201).json({
                success: true,
                message: "قسمت با موفقیت اضافه شد",
                episode: savedEpisode,
            });
        } catch (err: any) {
            console.error("ADMIN CREATE EPISODE ERROR:", err);

            res.status(500).json({
                success: false,
                message: err.message || "خطا در ثبت قسمت",
            });
        }
    }
);

// Public metadata for SEO — no video URLs or episodes
app.get("/api/public/seo", async (_req, res) => {
    try {
        // movies/series added since the last start get their slug here (the sitemap calls this hourly)
        await Promise.all([ensureSlugs(Movie), ensureSlugs(Series)]);

        const [movies, series] = await Promise.all([
            Movie.find({})
                .select("_id slug title description poster year rating genre")
                .sort({ year: -1 })
                .lean(),

            Series.find({})
                .select("_id slug title description poster year rating genre updatedAt")
                .sort({ year: -1 })
                .lean(),
        ]);

        res.set("Cache-Control", "public, max-age=300");

        res.json({
            movies,
            series,
        });
    } catch (err) {
        console.error("PUBLIC SEO API ERROR:", err);
        res.status(500).json({
            message: "خطا در دریافت اطلاعات عمومی آثار",
        });
    }
});

// Public info for one movie/series page (Google and logged-out visitors). Never includes video URLs.
// aliases are search typos, not real alternative titles, so they are left out
const PUBLIC_TITLE_FIELDS = "_id slug title description poster heroImage rating genre year product";

app.get("/api/public/movies/:key", async (req, res) => {
    try {
        const key = String(req.params.key).slice(0, 200);
        const movie = await Movie.findOne(keyQuery(key)).select(`${PUBLIC_TITLE_FIELDS} duration`).lean();
        if (!movie) return res.status(404).json({ message: "Movie not found" });
        res.set("Cache-Control", "public, max-age=300");
        res.json({ movie });
    } catch (err) {
        console.error("PUBLIC MOVIE ERROR:", err);
        res.status(500).json({ message: "Server error" });
    }
});

app.get("/api/public/series/:key", async (req, res) => {
    try {
        const key = String(req.params.key).slice(0, 200);
        const series = await Series.findOne(keyQuery(key)).select(`${PUBLIC_TITLE_FIELDS} updatedAt`).lean();
        if (!series) return res.status(404).json({ message: "Series not found" });
        const episodes = await Episode.find({ seriesId: series._id })
            .select("_id seasonNumber episodeNumber title duration")
            .sort({ seasonNumber: 1, episodeNumber: 1 })
            .lean();
        res.set("Cache-Control", "public, max-age=300");
        res.json({ series, episodes });
    } catch (err) {
        console.error("PUBLIC SERIES ERROR:", err);
        res.status(500).json({ message: "Server error" });
    }
});

//showSeries 
app.get("/api/series",
    async (req, res) => {
        const escapeRegex = (text: string) => {
            return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        };

        try {
            // ---------- Filter ----------
            const query: any = {};

            // Genre
            if (req.query.genre) {
                const genre = String(req.query.genre);

                query.genre = genreMap[genre] || genre;
            }

            // Rating
            if (req.query.rating) {
                query.rating = {
                    $gte: Number(req.query.rating),
                };
            }
            if (req.query.topWeek === "true") {
                query.topWeek = true;
            }
            // Search
            if (req.query.search) {
                const search = escapeRegex(String(req.query.search));

                query.$or = [
                    {
                        title: {
                            $regex: search,
                            $options: "i",
                        },
                    },
                    {
                        description: {
                            $regex: search,
                            $options: "i",
                        },
                    },
                    {
                        aliases: {
                            $regex: search,
                            $options: "i",
                        },
                    },
                ];
            }

            // Top Week
            if (req.query.topWeek === "true") {
                query.topWeek = true;
            }

            // ---------- Sort ----------
            let sort: any = {};

            switch (req.query.sort) {
                case "newest":
                    sort.year = -1;
                    break;

                case "oldest":
                    sort.year = 1;
                    break;

                case "highRating":
                    sort.rating = -1;
                    break;

                case "lowRating":
                    sort.rating = 1;
                    break;

                default:
                    sort.year = -1;
            }

            // ---------- Pagination ----------
            const page = Math.max(Number(req.query.page) || 1, 1);
            const limit = Math.min(
                Math.max(Number(req.query.limit) || 20, 1),
                50
            );

            const totalSeries = await Series.countDocuments(query);

            const totalPages = Math.max(
                1,
                Math.ceil(totalSeries / limit)
            );

            const series = await Series.find(query)
                .sort(sort)
                .skip((page - 1) * limit)
                .limit(limit);

            res.json({
                series,
                currentPage: page,
                totalPages,
                totalSeries,
            });

        } catch (err) {
            console.error("GET SERIES ERROR:", err);

            res.status(500).json({
                message: "خطا در دریافت سریال‌ها",
            });
        }
    });

app.post(
    "/api/admin/series/:seriesId/episodes/import",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const seriesId = String(req.params.seriesId);
            const { seriesName, filename } = req.body;

            if (!mongoose.Types.ObjectId.isValid(seriesId)) {
                return res.status(400).json({
                    success: false,
                    message: "شناسه سریال نامعتبر است",
                });
            }

            if (!seriesName || !filename) {
                return res.status(400).json({
                    success: false,
                    message: "نام سریال و فایل الزامی است",
                });
            }

            const series = await Series.findById(seriesId);

            if (!series) {
                return res.status(404).json({
                    success: false,
                    message: "سریال پیدا نشد",
                });
            }

            // جلوگیری از Path Traversal
            if (
                seriesName.includes("/") ||
                seriesName.includes("\\") ||
                seriesName.includes("..") ||
                filename.includes("/") ||
                filename.includes("\\") ||
                filename.includes("..")
            ) {
                return res.status(400).json({
                    success: false,
                    message: "مسیر فایل نامعتبر است",
                });
            }

            const parsed = parseEpisodeFilename(filename);

            if (!parsed) {
                return res.status(400).json({
                    success: false,
                    message:
                        "نام فایل باید به شکل S01E01.mkv یا S01E01.mp4 باشد",
                });
            }

            const seriesPath = "/mnt/alanbin/series";
            const folderPath = path.join(seriesPath, seriesName);

            const files = await fs.promises.readdir(folderPath);

            const actualFilename = files.find(
                (file) => file.toLowerCase() === filename.toLowerCase()
            );

            if (!actualFilename) {
                return res.status(404).json({
                    success: false,
                    message: "فایل در Storage پیدا نشد",
                });
            }

            const actualExtension = path
                .extname(actualFilename)
                .toLowerCase();

            const baseName = path.basename(
                actualFilename,
                path.extname(actualFilename)
            );

            const episodeQuery = {
                seriesId,
                seasonNumber: parsed.seasonNumber,
                episodeNumber: parsed.episodeNumber,
            };

            const existingEpisode = await Episode.findOne(episodeQuery);

            if (existingEpisode) {
                return res.status(409).json({
                    success: false,
                    message: "این قسمت قبلاً ثبت شده است",
                    episode: existingEpisode,
                });
            }

            const saveEpisode = async (finalFilename: string) => {
                const duplicate = await Episode.findOne(episodeQuery);
                if (duplicate) return duplicate;

                const videoUrl =
                    `/series-videos/${encodeURIComponent(seriesName)}/${encodeURIComponent(finalFilename)}`;

                return new Episode({
                    ...episodeQuery,
                    title: parsed.title,
                    videoUrl,
                }).save();
            };

            let readyFilename = "";

            if (actualExtension === ".mp4") {
                readyFilename = actualFilename;
            } else if (actualExtension === ".mkv") {
                const mp4Filename = files.find(
                    (file) =>
                        path.extname(file).toLowerCase() === ".mp4" &&
                        path
                            .basename(file, path.extname(file))
                            .toLowerCase() === baseName.toLowerCase()
                );

                if (mp4Filename) {
                    console.log("✅ Existing episode MP4 found:", mp4Filename);
                    readyFilename = mp4Filename;
                }
            }

            if (readyFilename) {
                const savedEpisode = await saveEpisode(readyFilename);

                return res.status(201).json({
                    success: true,
                    message: "قسمت با موفقیت اضافه شد",
                    episode: savedEpisode,
                });
            }

            if (actualExtension !== ".mkv") {
                return res.status(400).json({
                    success: false,
                    message: "فقط فایل‌های MP4 و MKV پشتیبانی می‌شوند",
                });
            }

            const outputFilename = `${baseName}.mp4`;
            const inputPath = path.join(folderPath, actualFilename);
            const outputPath = path.join(folderPath, outputFilename);
            const tempPath = path.join(
                folderPath,
                `.${outputFilename}.converting`
            );

            if (!episodeConversions.has(outputPath)) {
                const job = enqueueConversion(async () => {
                    console.log("🎬 Converting episode MKV:", actualFilename);

                    try {
                        await execFileAsync(
                            "ffmpeg",
                            [
                                "-nostdin",
                                "-loglevel", "error",
                                "-i", inputPath,
                                "-map", "0:v:0",
                                "-map", "0:a:0?",
                                "-c:v", "copy",
                                "-c:a", "aac",
                                "-b:a", "192k",
                                "-movflags", "+faststart",
                                "-f", "mp4",
                                "-y", tempPath,
                            ],
                            { maxBuffer: 10 * 1024 * 1024 }
                        );

                        await fs.promises.rename(tempPath, outputPath);
                        await saveEpisode(outputFilename);

                        console.log(
                            "✅ Episode converted and added:",
                            `${seriesName}/${outputFilename}`
                        );
                    } catch (err) {
                        console.error(
                            "EPISODE CONVERSION ERROR:",
                            `${seriesName}/${actualFilename}`,
                            err
                        );
                        await fs.promises
                            .rm(tempPath, { force: true })
                            .catch(() => {});
                    } finally {
                        episodeConversions.delete(outputPath);
                    }
                });

                episodeConversions.set(outputPath, job);
            }

            return res.status(202).json({
                success: true,
                queued: true,
                message:
                    `${filename} در صف تبدیل قرار گرفت؛ بعد از تبدیل خودکار اضافه می‌شود (${episodeConversions.size} فایل در صف)`,
            });
        } catch (err: any) {
            console.error(
                "IMPORT SERIES EPISODE ERROR:",
                err
            );

            res.status(500).json({
                success: false,
                message:
                    err.message ||
                    "خطا در اضافه کردن قسمت",
            });
        }
    }
);
// edit series
app.put(
    "/api/admin/series/:id",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const seriesId = String(req.params.id);

            if (!mongoose.Types.ObjectId.isValid(seriesId)) {
                return res.status(400).json({
                    success: false,
                    message: "شناسه سریال نامعتبر است",
                });
            }

            const series = await Series.findById(seriesId);

            if (!series) {
                return res.status(404).json({
                    success: false,
                    message: "سریال پیدا نشد",
                });
            }

            const {
                title,
                aliases,
                description,
                poster,
                rating,
                topWeek,
                genre,
                year,
                product,
            } = req.body;

            if (title !== undefined) {
                series.title = title;
            }

            if (aliases !== undefined) {
                series.aliases = aliases;
            }

            if (description !== undefined) {
                series.description = description;
            }

            if (poster !== undefined) {
                series.poster = poster;
            }

            if (rating !== undefined) {
                series.rating = rating;
            }

            if (topWeek !== undefined) {
                series.topWeek = topWeek;
            }

            if (genre !== undefined) {
                series.genre = genre;
            }

            if (year !== undefined) {
                series.year = year;
            }

            if (product !== undefined) {
                series.product = product;
            }

            const updatedSeries = await series.save();

            res.status(200).json({
                success: true,
                message: "سریال با موفقیت ویرایش شد",
                series: updatedSeries,
            });
        } catch (err: any) {
            console.error("ADMIN UPDATE SERIES ERROR:", err);

            res.status(500).json({
                success: false,
                message:
                    err.message ||
                    "خطا در ویرایش سریال",
            });
        }
    }
);
app.get(
    "/api/series/:id",
    checkSubscription,
    async (req, res) => {
        try {
            const id = String(req.params.id);

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({
                    message: "شناسه سریال نامعتبر است",
                });
            }

            const series = await Series.findById(id);

            if (!series) {
                return res.status(404).json({
                    message: "سریال پیدا نشد",
                });
            }

            const episodes = await Episode.find({
                seriesId: id,
            }).sort({
                seasonNumber: 1,
                episodeNumber: 1,
            });

            res.json({
                series,
                episodes,
            });

        } catch (err) {
            console.error("GET SERIES ERROR:", err);

            res.status(500).json({
                message: "خطا در دریافت سریال",
            });
        }
    }
);
//delete series
app.delete(
    "/api/admin/series/:id",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const { id } = req.params;
            const seriesId = String(id);

            if (!mongoose.Types.ObjectId.isValid(seriesId)) {
                return res.status(400).json({
                    success: false,
                    message: "شناسه سریال نامعتبر است",
                });
            }

            const series = await Series.findById(seriesId);

            if (!series) {
                return res.status(404).json({
                    success: false,
                    message: "سریال پیدا نشد",
                });
            }

            await Episode.deleteMany({
                seriesId: seriesId,
            });

            await Series.findByIdAndDelete(seriesId);

            res.status(200).json({
                success: true,
                message: "سریال و قسمت‌های آن با موفقیت حذف شدند",
            });
        } catch (err: any) {
            console.error(
                "ADMIN DELETE SERIES ERROR:",
                err
            );

            res.status(500).json({
                success: false,
                message:
                    err.message ||
                    "خطا در حذف سریال",
            });
        }
    }
);


// The home slider keeps its random pick in the browser for a few hours.
// When this number changes, every browser picks again on its next visit.
app.get("/api/hero-version", async (_req, res) => {
    try {
        const setting = await Setting.findOne({ key: "heroVersion" }).lean();
        res.set("Cache-Control", "no-store");
        res.json({ version: Number(setting?.value) || 0 });
    } catch (err) {
        console.error("HERO VERSION ERROR:", err);
        res.status(500).json({ message: "Server error" });
    }
});

app.post("/api/admin/hero/shuffle",
    checkSubscription,
    adminMiddleware,
    async (_req, res) => {
        try {
            const version = Date.now();
            await Setting.updateOne({ key: "heroVersion" }, { $set: { value: version } }, { upsert: true });
            res.json({ success: true, version });
        } catch (err) {
            console.error("HERO SHUFFLE ERROR:", err);
            res.status(500).json({ success: false, message: "خطا در تغییر اسلایدر" });
        }
    });

app.get("/api/movies/top", async (req, res) => {


    try {
        const topMovies = await Movie.find({ topWeek: true });

        res.json(topMovies);
    } catch (error) {
        console.error("TOP MOVIES ERROR:", error);

        res.status(500).json({
            message: "خطا در دریافت فیلم‌های برتر",
            error,
        });
    }
});
//فیلم مورد علاقه اضافه کردن یا حذف کردن

type ContentType = "movie" | "series";

// افزودن یا حذف فیلم و سریال از یک لیست مشترک

app.post(
    "/api/favorites/:contentType/:contentId",
    async (req, res) => {
        try {
            const token = req.cookies.token;

            if (!token) {
                return res.status(401).json({
                    message: "احراز هویت نشده",
                });
            }

            const { contentType, contentId } = req.params;

            // تبدیل movies به movie
            const type =
                contentType === "movies" ? "movie" : contentType;

            if (
                !["movie", "series"].includes(type) ||
                !mongoose.isValidObjectId(contentId)
            ) {
                return res.status(400).json({
                    message: "نوع محتوا یا شناسه نامعتبر است",
                });
            }

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET!
            ) as { id: string };

            const user = await User.findById(decoded.id);

            if (!user) {
                return res.status(404).json({
                    message: "کاربر پیدا نشد",
                });
            }

            const contentTypeValue = type as ContentType;
            const id = new mongoose.Types.ObjectId(contentId);

            // بررسی علاقه‌مندی جدید
            const favoriteIndex = user.favorites.findIndex(
                (item: any) =>
                    item.contentType === contentTypeValue &&
                    item.contentId.toString() === contentId
            );

            // بررسی علاقه‌مندی قدیمی فیلم‌ها
            const legacyMovieExists =
                contentTypeValue === "movie" &&
                user.favoriteTitle.some(
                    (movieId: any) =>
                        movieId.toString() === contentId
                );

            if (favoriteIndex !== -1) {
                user.favorites.splice(favoriteIndex, 1);
            } else if (legacyMovieExists) {
                user.favoriteTitle = user.favoriteTitle.filter(
                    (movieId: any) =>
                        movieId.toString() !== contentId
                ) as typeof user.favoriteTitle;
            } else {
                user.favorites.push({
                    contentId: id,
                    contentType: contentTypeValue,
                });
            }

            await user.save();
            const isFavorite = user.favorites.some(
                (item: any) =>
                    item.contentType === contentTypeValue &&
                    item.contentId.toString() === contentId
            ) || (
                    contentTypeValue === "movie" &&
                    user.favoriteTitle.some(
                        (movieId: any) => movieId.toString() === contentId
                    )
                );


            return res.json({
                success: true,
                isFavorite,
                message: "علاقه‌مندی به‌روزرسانی شد",
            });

        } catch (error) {
            console.error("TOGGLE FAVORITE ERROR:", error);

            return res.status(500).json({
                message: "خطا در تغییر علاقه‌مندی",
            });
        }
    }
);

// دریافت تمام علاقه‌مندی‌ها در یک آرایه
app.get("/api/favorites", async (req, res) => {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                message: "احراز هویت نشده",
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET!
        ) as { id: string };

        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(404).json({
                message: "کاربر پیدا نشد",
            });
        }

        // تبدیل علاقه‌مندی‌های قدیمی فیلم به ساختار مشترک
        const legacyMovieIds = user.favoriteTitle.map(
            (id: any) => id.toString()
        );

        const favoriteItems = user.favorites.map((item: any) => ({
            contentId: item.contentId.toString(),
            contentType: item.contentType as ContentType,
        }));

        const combined = [
            ...favoriteItems,
            ...legacyMovieIds
                .filter(
                    (id: string) =>
                        !favoriteItems.some(
                            (item: any) =>
                                item.contentType === "movie" &&
                                item.contentId === id
                        )
                )
                .map((id: string) => ({
                    contentId: id,
                    contentType: "movie" as const,
                })),
        ];

        // دریافت فیلم‌ها و سریال‌ها
        const movieIds = combined
            .filter((item) => item.contentType === "movie")
            .map((item) => item.contentId);

        const seriesIds = combined
            .filter((item) => item.contentType === "series")
            .map((item) => item.contentId);

        const [movies, series] = await Promise.all([
            Movie.find({ _id: { $in: movieIds } }).lean(),
            Series.find({ _id: { $in: seriesIds } }).lean(),
        ]);

        const favorites = [
            ...movies.map((movie) => ({
                ...movie,
                contentType: "movie" as const,
            })),
            ...series.map((item) => ({
                ...item,
                contentType: "series" as const,
            })),
        ];

        // حفظ ترتیب لیست علاقه‌مندی‌ها
        const order = new Map(
            combined.map((item, index) => [
                `${item.contentType}:${item.contentId}`,
                index,
            ])
        );

        favorites.sort(
            (a, b) =>
                (order.get(`${a.contentType}:${a._id}`) ?? Infinity) -
                (order.get(`${b.contentType}:${b._id}`) ?? Infinity)
        );

        return res.json({ favorites });
    } catch (error) {
        console.error("GET FAVORITES ERROR:", error);

        return res.status(500).json({
            message: "خطا در دریافت علاقه‌مندی‌ها",
        });
    }
});

//دریافت فیلم مورد علاقه

//auth 
app.post('/api/auth/register', registerLimiter, async (req, res) => {
    try {
        const fullName = str(req.body?.fullName, 80);
        const phoneNumber = str(req.body?.phoneNumber, 30);
        const email = str(req.body?.email, 254).toLowerCase();
        const password = typeof req.body?.password === "string" ? req.body.password : "";
        const country = str(req.body?.country, 80);
        const city = str(req.body?.city, 80);

        if (fullName.length < 2) {
            return res.status(400).json({ message: "نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد" });
        }
        if (!EMAIL_RE.test(email)) {
            return res.status(400).json({ message: "ایمیل معتبر نیست" });
        }
        const phoneDigits = phoneNumber.replace(/\D/g, "");
        if (phoneDigits.length < 7 || phoneDigits.length > 15) {
            return res.status(400).json({ message: "شماره موبایل معتبر نیست" });
        }
        if (password.length < 8 || password.length > 128) {
            return res.status(400).json({ message: "رمز عبور باید حداقل ۸ کاراکتر باشد" });
        }

        const existingUser = await User.findOne(emailQuery(email));

        if (existingUser) {
            return res.status(400).json({
                message: "ایمیل قبلاً ثبت شده"
            });
        }

        // Free trial: once per phone number (same digits = same person)
        let trialExpireDate: Date | undefined;
        if (TRIAL_DAYS > 0) {
            const last7 = phoneDigits.slice(-7);
            const samePhone = await User.find(
                { phoneNumber: { $regex: last7.split("").join("\\D*") + "\\D*$" } },
                { phoneNumber: 1 }
            ).lean();
            const phoneUsed = samePhone.some((u) => {
                const d = String(u.phoneNumber || "").replace(/\D/g, "");
                const a = d.slice(-9), b = phoneDigits.slice(-9);
                return a.length >= 7 && a === b;
            });
            if (!phoneUsed) {
                trialExpireDate = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
            }
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            fullName,
            phoneNumber,
            email,
            password: hashedPassword,
            country,
            city,
            ...(trialExpireDate && {
                subscriptionExpireDate: trialExpireDate,
                trialStartedAt: new Date(),
            }),
        });

        // log the new user straight in
        issueAuthCookie(res, user);

        res.status(201).json({
            message: "ثبت نام موفق",
            userId: user._id,
            trialDays: trialExpireDate ? TRIAL_DAYS : 0,
        });

    } catch (err) {
        console.error("register error:", err);
        res.status(500).json({
            message: "خطا در ثبت نام"
        });
    }
});
//لاگین
app.post('/api/auth/login', loginLimiter, async (req, res) => {
    try {
        const email = str(req.body?.email, 254);
        const password = typeof req.body?.password === "string" ? req.body.password : "";
        const invalid = () => res.status(400).json({ message: "ایمیل یا رمز عبور اشتباه است" });

        if (!email || !password) {
            return invalid();
        }

        const user = await User.findOne(emailQuery(email));

        if (!user) {
            // same answer as a wrong password, so nobody can test which emails have accounts
            await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
            return invalid();
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return invalid();
        }

        issueAuthCookie(res, user);

        res.json({
            message: "ورود موفق",
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role
            }
        });

    } catch (err) {
        console.error("login error:", err);
        res.status(500).json({
            message: "خطا در ورود"
        });
    }
});

// فراموشی رمز: لینک تغییر رمز به ایمیل
app.post("/api/auth/forgot-password", passwordResetLimiter, async (req, res) => {
    const email = str(req.body?.email, 254);
    // always the same answer, whether or not the email has an account
    // mailEnabled says whether email sending is set up at all (same for every request, reveals nothing about accounts)
    const done = () =>
        res.json({
            message: "اگر این ایمیل در الان‌بین حساب داشته باشد، لینک تغییر رمز برایش ارسال شد.",
            mailEnabled: mailEnabled(),
        });

    try {
        if (!EMAIL_RE.test(email)) {
            return res.status(400).json({ message: "ایمیل معتبر نیست" });
        }

        const user = await User.findOne(emailQuery(email));
        if (!user) return done();

        const rawToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

        await User.updateOne(
            { _id: user._id },
            { $set: { resetPasswordTokenHash: tokenHash, resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000) } }
        );

        const link = `${SITE_URL}/reset-password?token=${rawToken}`;
        const mail = resetPasswordEmail(user.fullName, link);
        await sendMail(user.email, mail.subject, mail.html, mail.text);

        return done();
    } catch (err) {
        console.error("forgot-password error:", err);
        return done();
    }
});

app.post("/api/auth/reset-password", passwordResetLimiter, async (req, res) => {
    try {
        const token = str(req.body?.token, 200);
        const password = typeof req.body?.password === "string" ? req.body.password : "";

        if (!/^[a-f0-9]{64}$/.test(token)) {
            return res.status(400).json({ message: "لینک تغییر رمز نامعتبر است" });
        }
        if (password.length < 8 || password.length > 128) {
            return res.status(400).json({ message: "رمز عبور باید حداقل ۸ کاراکتر باشد" });
        }

        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        const user = await User.findOne({
            resetPasswordTokenHash: tokenHash,
            resetPasswordExpires: { $gt: new Date() },
        });

        if (!user) {
            return res.status(400).json({ message: "لینک تغییر رمز نامعتبر است یا منقضی شده. دوباره درخواست بدهید." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const updated = await User.findByIdAndUpdate(
            user._id,
            {
                $set: { password: hashedPassword },
                $unset: { resetPasswordTokenHash: 1, resetPasswordExpires: 1 },
                $inc: { tokenVersion: 1 },
            },
            { new: true }
        );

        // every old session is now invalid; log in on this device with the new password
        if (updated) issueAuthCookie(res, updated);

        return res.json({ message: "رمز عبور با موفقیت تغییر کرد" });
    } catch (err) {
        console.error("reset-password error:", err);
        return res.status(500).json({ message: "خطا در تغییر رمز عبور" });
    }
});
//لاگ اوت
app.post("/api/auth/logout", (req, res) => {
    clearAuthCookie(res);

    res.json({
        message: "خروج موفق",
    });

});
//دیتای منو و اکانت
app.get("/api/auth/me", async (req, res) => {

    try {
        const token = req.cookies.token;


        if (!token) {
            return res.status(401).json({
                isAuthenticated: false,
                message: "احراز هویت نشده"
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET!
        ) as {
            id: string;
            role: string;
            tv?: number;
        };

        const user = await User.findById(decoded.id)

        if (!user || !tokenMatchesUser(decoded, user)) {
            clearAuthCookie(res);

            return res.status(401).json({
                success: false,
                isAuthenticated: false,
                code: user ? "SESSION_EXPIRED" : "ACCOUNT_DELETED",
                message: user ? "لطفاً دوباره وارد شوید" : "حساب کاربری شما حذف شده است"
            });
        }

        res.status(200).json({
            isAuthenticated: true,
            user: {
                _id: user._id,
                fullName: user.fullName,
                phoneNumber: user.phoneNumber,
                email: user.email,
                country: user.country,
                city: user.city,
                role: user.role,
                subscriptionExpireDate: user.subscriptionExpireDate,
                hasActiveSubscription: hasActiveSubscription(user),
                isTrial:
                    !!user.trialStartedAt &&
                    !!user.subscriptionExpireDate &&
                    new Date(user.subscriptionExpireDate).getTime() - new Date(user.trialStartedAt).getTime() <=
                        (Math.max(TRIAL_DAYS, 7) + 1) * 24 * 60 * 60 * 1000, // 7: older trials were a week long
            }
        });

    } catch (err) {
        res.status(401).json({
            isAuthenticated: false,
            message: "توکن نامعتبر است"
        });
    }
});

// آمار عمومی برای صفحه‌ی اصلی
let publicStatsCache: { at: number; data: unknown } | null = null;
app.get("/api/public/stats", async (_req, res) => {
    try {
        if (!publicStatsCache || Date.now() - publicStatsCache.at > 10 * 60 * 1000) {
            const [movies, series, episodes] = await Promise.all([
                Movie.countDocuments(),
                Series.countDocuments(),
                Episode.countDocuments(),
            ]);
            publicStatsCache = { at: Date.now(), data: { movies, series, episodes, trialDays: TRIAL_DAYS } };
        }
        res.setHeader("Cache-Control", "public, max-age=600");
        res.json(publicStatsCache.data);
    } catch (err) {
        console.error("public stats error:", err);
        res.status(500).json({ message: "error" });
    }
});

//tiecket
// ثبت درخواست‌های کاربر
app.post("/api/requests", async (req, res) => {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                message: "برای ارسال درخواست باید وارد حساب شوید"
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET!
        ) as {
            id: string;
            role: string;
        };

        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(404).json({
                message: "کاربر پیدا نشد"
            });
        }

        const {
            type,
            subject,
            message,
            movieTitle,
            page
        } = req.body;

        // بررسی نوع درخواست
        if (!["bug", "film", "contact"].includes(type)) {
            return res.status(400).json({
                message: "نوع درخواست نامعتبر است"
            });
        }

        // پیام برای همه فرم‌ها اجباری است
        if (!message?.trim()) {
            return res.status(400).json({
                message: "متن پیام الزامی است"
            });
        }

        // درخواست فیلم باید عنوان فیلم داشته باشد
        if (type === "film" && !movieTitle?.trim()) {
            return res.status(400).json({
                message: "نام فیلم الزامی است"
            });
        }

        const newRequest = new Request({
            type,
            user: user._id,

            // اطلاعات کاربر از دیتابیس گرفته می‌شود
            name: user.fullName,
            email: user.email,

            subject: subject || "",
            message: message.trim(),
            movieTitle: movieTitle || "",
            page: page || "",

            status: "pending"
        });

        const savedRequest = await newRequest.save();

        res.status(201).json({
            success: true,
            message: "درخواست با موفقیت ثبت شد",
            request: savedRequest
        });

    } catch (err) {
        console.error("REQUEST ERROR:", err);

        res.status(500).json({
            message: "خطا در ثبت درخواست"
        });
    }
});
app.get(
    "/api/admin/requests",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const requests = await Request.find()
                .populate("user", "fullName email phoneNumber")
                .sort({ createdAt: -1 });

            res.status(200).json({
                success: true,
                requests,
            });
        } catch (err) {
            console.error("ADMIN REQUESTS ERROR:", err);

            res.status(500).json({
                success: false,
                message: "خطا در دریافت درخواست‌ها",
            });
        }
    }
);
app.put(
    "/api/admin/requests/:id",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const { id } = req.params;
            const { status } = req.body;

            const allowedStatuses = [
                "pending",
                "reviewing",
                "resolved",
                "rejected"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "وضعیت نامعتبر است"
                });
            }

            const updatedRequest = await Request.findByIdAndUpdate(
                id,
                { status },
                {
                    new: true,
                    runValidators: true
                }
            ).populate(
                "user",
                "fullName email phoneNumber"
            );

            if (!updatedRequest) {
                return res.status(404).json({
                    success: false,
                    message: "درخواست پیدا نشد"
                });
            }

            res.status(200).json({
                success: true,
                message: "وضعیت درخواست با موفقیت تغییر کرد",
                request: updatedRequest
            });

        } catch (err) {
            console.error("UPDATE REQUEST ERROR:", err);

            res.status(500).json({
                success: false,
                message: "خطا در بروزرسانی درخواست"
            });
        }
    }
);
// حذف درخواست
app.delete(
    "/api/admin/requests/:id",
    checkSubscription,
    adminMiddleware,
    async (req, res) => {
        try {
            const { id } = req.params;

            const deletedRequest = await Request.findByIdAndDelete(id);

            if (!deletedRequest) {
                return res.status(404).json({
                    success: false,
                    message: "درخواست پیدا نشد"
                });
            }

            res.status(200).json({
                success: true,
                message: "درخواست با موفقیت حذف شد"
            });

        } catch (err) {
            console.error("DELETE REQUEST ERROR:", err);

            res.status(500).json({
                success: false,
                message: "خطا در حذف درخواست"
            });
        }
    }
);
// movie 
app.get("/api/movies/:id",
    checkSubscription,
    async (req, res) => {
        try {
            const id = String(req.params.id);

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({
                    message: "Invalid ID"
                });
            }

            const movie = await Movie.findById(id);

            if (!movie) {
                return res.status(404).json({ message: "Movie not found" });
            }

            res.json(movie);

        } catch (err) {
            console.error(err);

            res.status(500).json({ message: "Server error" });
        }
    });
// شروع سرور
app.get("/api/stream-token", checkSubscription, (req, res) => {
    try {
        const rawPath = req.query.path;

        if (typeof rawPath !== "string") {
            return res.status(400).json({
                success: false,
                message: "invalid path",
            });
        }

        const p = decodeURIComponent(rawPath);

        const validPath =
            /^\/videos\/[^/]+\.mp4$/i.test(p) ||
            /^\/series-videos\/[^/]+\/[^/]+\.mp4$/i.test(p);

        if (!validPath || p.includes("..") || p.includes("\\")) {
            return res.status(400).json({
                success: false,
                message: "invalid path",
            });
        }

        const decoded = jwt.verify(
            req.cookies.token,
            process.env.JWT_SECRET!
        ) as { id: string };

        const token = signStreamToken(decoded.id, p);

        res.setHeader("Cache-Control", "no-store");

        return res.json({
            url: `${p}?st=${encodeURIComponent(token)}`,
        });
    } catch {
        return res.status(400).json({
            success: false,
            message: "invalid path",
        });
    }
});
app.listen(PORT, () => {
    console.log(`🚀 سرور روی پورت ${PORT} در حال اجراست!`);
    console.log(`📍 آدرس API: http://localhost:${PORT}/api/users`);

});
