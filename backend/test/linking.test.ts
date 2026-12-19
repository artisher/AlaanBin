import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { BOT_TOKEN, cookieFor, createUser, linkUser, message, signInitData, startApp } from "./helpers";
import { Request as SupportRequest } from "../src/models/Request";
import { User } from "../src/models/User";
import { verifyInitData } from "../src/telegram/init-data";
import { TelegramLink, TelegramLinkToken, TelegramOrder } from "../src/telegram/models";

const TG = 2001;
let app: Awaited<ReturnType<typeof startApp>>;
before(async () => { app = await startApp(); });
after(() => app.stop());
beforeEach(() => app.reset());

const newToken = async (user: any): Promise<string> =>
    (await app.request("POST", "/link-token", {}, cookieFor(user))).body.token;
const linkInApp = (telegramId: number, token: string) =>
    app.request("POST", "/link", { initData: signInitData({ id: telegramId }), token });
const press = (telegramId: number, token: string) =>
    app.webhook({ callback_query: { id: "c", from: { id: telegramId }, data: `link:${token}` } });

test("initData: accepts a genuine one, rejects forged, changed, old and malformed ones", () => {
    const good = signInitData({ id: TG, username: "ali" });
    assert.equal(verifyInitData(good, BOT_TOKEN)?.id, TG);
    const changed = new URLSearchParams(good);
    changed.set("user", JSON.stringify({ id: 1 }));
    const bad = [
        changed.toString(),
        signInitData({ id: TG }, { token: "999:other-bot" }),
        signInitData({ id: TG }, { ageSeconds: 2 * 60 * 60 }),
        signInitData({ id: TG }, { ageSeconds: -600 }),
        signInitData({ id: "2001" }),
        signInitData({ id: TG, is_bot: true }),
        `${good}&user=${encodeURIComponent('{"id":1}')}`,
        good.replace(/hash=[^&]+/, "hash=00"),
        "",
        undefined,
        { id: TG },
    ];
    for (const value of bad) assert.equal(verifyInitData(value, BOT_TOKEN), null);
    assert.equal(verifyInitData(good, ""), null);
});

test("Mini App sign-in: only linked users get a cookie, admins never do", async () => {
    const auth = (id: number) => app.request("POST", "/auth", { initData: signInitData({ id }) });
    const unknown = await auth(TG);
    assert.deepEqual([unknown.body.linked, unknown.cookie], [false, null]);

    await linkUser(await createUser(), TG);
    const known = await auth(TG);
    assert.equal(known.body.signedIn, true);
    assert.match(known.cookie!, /^token=.*HttpOnly/i);

    await linkUser(await createUser({ role: "admin" }), 3);
    const admin = await auth(3);
    assert.deepEqual([admin.body, admin.cookie], [{ linked: true, signedIn: false }, null]);

    const forged = await app.request("POST", "/auth", { initData: "user=%7B%22id%22%3A2001%7D&hash=" + "0".repeat(64) });
    assert.deepEqual([forged.status, forged.cookie], [401, null]);
});

test("link token works once and is stored only as a hash", async () => {
    const user = await createUser();
    const token = await newToken(user);
    assert.ok(!JSON.stringify(await TelegramLinkToken.find().lean()).includes(token));
    assert.equal((await linkInApp(TG, token)).status, 200);
    assert.equal((await linkInApp(TG, token)).status, 400);
    assert.equal((await linkInApp(TG + 1, token)).status, 400);
    assert.equal(await TelegramLink.countDocuments(), 1);
});

test("simultaneous use of one token links one Telegram account", async () => {
    const token = await newToken(await createUser());
    const results = await Promise.all([1, 2, 3, 4, 5].map((i) => linkInApp(TG + i, token)));
    assert.equal(results.filter((r) => r.status === 200).length, 1);
    assert.equal(await TelegramLink.countDocuments(), 1);
});

test("expired link tokens are refused in the Mini App and in the bot", async () => {
    const token = await newToken(await createUser());
    await TelegramLinkToken.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    assert.equal((await linkInApp(TG, token)).status, 400);
    await app.webhook(message(TG, `/start ${token}`));
    await press(TG, token);
    assert.equal(await TelegramLink.countDocuments(), 0);
});

test("a newer token cancels the older one; a token needs login", async () => {
    const user = await createUser();
    const old = await newToken(user);
    await newToken(user);
    assert.equal((await linkInApp(TG, old)).status, 400);
    assert.equal((await app.request("POST", "/link-token", {})).status, 401);
});

test("bot asks first, and only the person who opened the link can confirm", async () => {
    const user = await createUser({ email: "someone@example.test" });
    const token = await newToken(user);
    await app.webhook(message(TG, `/start ${token}`));
    const [question] = app.sent("sendMessage");
    assert.match(question.text, /so\*\*\*@example\.test/);
    assert.ok(Buffer.byteLength(question.reply_markup.inline_keyboard[0][0].callback_data) <= 64);
    assert.equal(await TelegramLink.countDocuments(), 0);

    await press(TG + 1, token);
    assert.equal(await TelegramLink.countDocuments(), 0);
    await press(TG, token);
    assert.ok(await TelegramLink.exists({ telegramId: TG, user: user._id }));
});

test("buying on the website: confirming in the bot leads straight to the right invoice", async () => {
    const user = await createUser();
    const start = async (planId: unknown) => {
        app.calls.length = 0;
        const { body } = await app.request("POST", "/link-token", { planId }, cookieFor(user));
        await app.webhook(message(TG, `/start ${body.token}`));
        assert.equal(app.sent("createInvoiceLink").length, 0);
        await press(TG, body.token);
        return app.sent("sendMessage").at(-1).reply_markup.inline_keyboard[0][0];
    };
    const button = await start("6m");
    const [invoice] = app.sent("createInvoiceLink");
    assert.equal(invoice.prices[0].amount, 1350);
    assert.equal(button.url, `https://t.me/$${invoice.payload}`);
    const order = await TelegramOrder.findOne({ payload: invoice.payload });
    assert.ok(order!.user.equals(user._id) && order!.telegramId === TG);

    for (const unknown of ["99m", { $ne: 1 }, undefined]) assert.ok((await start(unknown)).web_app);
});

test("one Telegram per account and one account per Telegram, until unlinked or deleted", async () => {
    const [a, b] = [await createUser(), await createUser()];
    await linkUser(a, TG);
    assert.equal((await linkInApp(TG, await newToken(b))).status, 409);
    assert.equal((await linkInApp(TG + 1, await newToken(a))).status, 409);

    await app.request("DELETE", "/link", undefined, cookieFor(a));
    assert.equal((await linkInApp(TG, await newToken(b))).status, 200);

    await User.deleteOne({ _id: b._id });
    assert.equal((await linkInApp(TG, await newToken(a))).status, 200);
});

test("/paysupport explains itself, saves a message for the admin and limits spam", async () => {
    await app.webhook(message(TG, "/paysupport"));
    assert.match(app.sent("sendMessage")[0].text, /support@alanbin\.com/);
    assert.equal(await SupportRequest.countDocuments(), 0);
    for (let i = 0; i < 5; i++) await app.webhook(message(TG, "/paysupport پولم کم شد"));
    assert.equal(await SupportRequest.countDocuments(), 3);
    await app.webhook(message(TG, "/terms"));
    assert.match(app.sent("sendMessage").at(-1).text, /\/terms$/);
});

test("without bot settings every route is switched off", async () => {
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
    process.env.TELEGRAM_WEBHOOK_SECRET = "";
    try {
        assert.equal((await app.webhook({}, "")).status, 503);
    } finally {
        process.env.TELEGRAM_WEBHOOK_SECRET = secret;
    }
});
