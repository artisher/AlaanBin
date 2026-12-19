import crypto from "node:crypto";
import type { AddressInfo } from "node:net";
import cookieParser from "cookie-parser";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

export const BOT_TOKEN = "123456:TEST-token";
export const SECRET = "test-webhook-secret";
Object.assign(process.env, {
    TELEGRAM_BOT_TOKEN: BOT_TOKEN,
    TELEGRAM_WEBHOOK_SECRET: SECRET,
    TELEGRAM_BOT_USERNAME: "TestBot",
    JWT_SECRET: "test-jwt",
    CLIENT_URL: "https://example.test",
    APP_ENV: "test",
});

import { User } from "../src/models/User";
import { modelsReady, TelegramLink, TelegramOrder } from "../src/telegram/models";
import { createTelegramRouter } from "../src/telegram/routes";

export const DAY = 24 * 60 * 60 * 1000;

/** Temporary database + real HTTP server + a fake Telegram that records every call. */
export async function startApp() {
    const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
    await mongoose.connect(mongo.getUri("test"));
    await modelsReady();

    const calls: { method: string; params: any }[] = [];
    const fake = { reply: (_method: string, _params: any): any => undefined };
    const api = async (method: string, params: any) => {
        calls.push({ method, params });
        const custom = await fake.reply(method, params);
        return custom ?? (method === "createInvoiceLink" ? `https://t.me/$${params.payload}` : true);
    };

    const app = express();
    app.use(express.json(), cookieParser());
    app.use("/api/telegram", createTelegramRouter(api));
    const server = app.listen(0);
    await new Promise((r) => server.once("listening", r));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/telegram`;

    const request = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
        const res = await fetch(base + path, {
            method,
            headers: { "Content-Type": "application/json", ...headers },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        const text = await res.text();
        return { status: res.status, body: text ? JSON.parse(text) : null, cookie: res.headers.get("set-cookie") };
    };
    const webhook = (update: unknown, secret = SECRET) =>
        request("POST", "/webhook", update, { "X-Telegram-Bot-Api-Secret-Token": secret });

    return {
        calls,
        fake,
        request,
        webhook,
        sent: (method: string) => calls.filter((c) => c.method === method).map((c) => c.params),
        reset: async () => {
            calls.length = 0;
            fake.reply = () => undefined;
            await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
        },
        stop: async () => {
            server.closeAllConnections();
            server.close();
            await mongoose.disconnect();
            await mongo.stop();
        },
    };
}

let n = 0;
export const createUser = (extra: object = {}) =>
    User.create({ fullName: "Test User", phoneNumber: "0000000", email: `user${++n}@example.test`, password: "x", ...extra });

export const cookieFor = (user: any) => ({
    Cookie: `token=${jwt.sign({ id: String(user._id), tv: user.tokenVersion ?? 0 }, "test-jwt")}`,
});

export const linkUser = (user: any, telegramId: number) => TelegramLink.create({ user: user._id, telegramId });

export const createOrder = (user: any, telegramId: number, extra: object = {}) =>
    TelegramOrder.create({
        payload: crypto.randomBytes(24).toString("hex"),
        user: user._id,
        telegramId,
        planId: "1m",
        days: 30,
        stars: 250,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        ...extra,
    });

export const paymentUpdate = (telegramId: number, payload: string, extra: object = {}) => ({
    message: {
        from: { id: telegramId },
        chat: { id: telegramId, type: "private" },
        successful_payment: {
            currency: "XTR",
            total_amount: 250,
            invoice_payload: payload,
            telegram_payment_charge_id: "charge-1",
            provider_payment_charge_id: "p",
            ...extra,
        },
    },
});

export function signInitData(user: object, { token = BOT_TOKEN, ageSeconds = 5 } = {}) {
    const params = new URLSearchParams({
        auth_date: String(Math.floor(Date.now() / 1000) - ageSeconds),
        query_id: "AAE",
        signature: "third-party-signature",
        user: JSON.stringify(user),
    });
    const check = [...params].map(([k, v]) => `${k}=${v}`).sort().join("\n");
    const key = crypto.createHmac("sha256", "WebAppData").update(token).digest();
    params.set("hash", crypto.createHmac("sha256", key).update(check).digest("hex"));
    return params.toString();
}

export const message = (telegramId: number, text: string) => ({
    message: { from: { id: telegramId, first_name: "T" }, chat: { id: telegramId, type: "private" }, text },
});
