import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { DAY, cookieFor, createOrder, createUser, linkUser, paymentUpdate, startApp } from "./helpers";
import { User } from "../src/models/User";
import { handleUpdate } from "../src/telegram/bot";
import { BotApiError } from "../src/telegram/bot-api";
import { TelegramOrder, TelegramPayment } from "../src/telegram/models";

const TG = 1001;
let app: Awaited<ReturnType<typeof startApp>>;
before(async () => { app = await startApp(); });
after(() => app.stop());
beforeEach(() => app.reset());

const daysLeft = async (user: any) =>
    Math.round((((await User.findById(user._id))!.subscriptionExpireDate?.getTime() ?? Date.now()) - Date.now()) / DAY) + 0; // + 0 turns -0 into 0

const buyer = async (extra: object = {}) => {
    const user = await createUser(extra);
    await linkUser(user, TG);
    return user;
};
const preCheckout = (payload: string, extra: object = {}) => ({
    pre_checkout_query: { id: "q1", from: { id: TG }, currency: "XTR", total_amount: 250, invoice_payload: payload, ...extra },
});

test("webhook refuses a wrong or missing secret", async () => {
    const user = await buyer();
    const order = await createOrder(user, TG);
    assert.equal((await app.webhook(paymentUpdate(TG, order.payload), "wrong")).status, 401);
    assert.equal((await app.request("POST", "/webhook", paymentUpdate(TG, order.payload))).status, 401);
    assert.equal(await daysLeft(user), 0);
});

test("invoice uses XTR, one price and the server's amount, whatever the client sends", async () => {
    const user = await buyer();
    const res = await app.request("POST", "/invoice", { planId: "3m", stars: 1, days: 9999 }, cookieFor(user));
    assert.equal(res.status, 200);
    const [invoice] = app.sent("createInvoiceLink");
    assert.equal(invoice.currency, "XTR");
    assert.deepEqual(invoice.prices.map((p: any) => p.amount), [700]);
    assert.equal(invoice.subscription_period, undefined);
    assert.ok([...invoice.title].length <= 32 && [...invoice.description].length <= 255);
    assert.ok(Buffer.byteLength(invoice.payload) <= 128);
    const order = await TelegramOrder.findOne({ payload: invoice.payload });
    assert.deepEqual([order!.stars, order!.days, order!.telegramId], [700, 90, TG]);

    // a second tap gets the same open invoice
    const again = await app.request("POST", "/invoice", { planId: "3m" }, cookieFor(user));
    assert.equal(again.body.url, res.body.url);
    assert.equal(await TelegramOrder.countDocuments(), 1);
});

test("invoice needs login, a linked Telegram and a real plan", async () => {
    const unlinked = await createUser();
    assert.equal((await app.request("POST", "/invoice", { planId: "1m" })).status, 401);
    assert.equal((await app.request("POST", "/invoice", { planId: "1m" }, cookieFor(unlinked))).status, 409);
    const user = await buyer();
    assert.equal((await app.request("POST", "/invoice", { planId: "99m" }, cookieFor(user))).status, 400);
});

test("website invoice needs no linked Telegram; whoever pays, the buyer's site account gets the days", async () => {
    const user = await createUser({ email: "buyer@example.test" });
    assert.equal((await app.request("POST", "/invoice", { planId: "1m", site: true })).status, 401);
    const buy = () => app.request("POST", "/invoice", { planId: "1m", site: true }, cookieFor(user));
    const { body } = await buy();
    assert.equal((await buy()).body.url, body.url);
    const [invoice] = app.sent("createInvoiceLink");
    assert.ok(invoice.description.includes("bu***@example.test") && !invoice.description.includes("buyer@"));
    assert.ok(invoice.description.length <= 255);

    const payer = 4242;
    await app.webhook(preCheckout(invoice.payload, { from: { id: payer } }));
    await app.webhook(preCheckout(invoice.payload, { from: { id: payer }, total_amount: 1 }));
    assert.deepEqual(app.sent("answerPreCheckoutQuery").map((a) => a.ok), [true, false]);

    await app.webhook(paymentUpdate(payer, invoice.payload));
    await app.webhook(paymentUpdate(payer, invoice.payload));
    assert.equal(await daysLeft(user), 30);

    // paid once: the same link is refused, and a new purchase gets a new invoice
    await app.webhook(preCheckout(invoice.payload, { from: { id: payer } }));
    assert.equal(app.sent("answerPreCheckoutQuery").at(-1).ok, false);
    assert.notEqual((await buy()).body.url, body.url);

    // the refund goes to the Telegram account that paid
    const payment = await TelegramPayment.findOne();
    const admin = await createUser({ role: "admin" });
    await app.request("POST", `/admin/payments/${payment!._id}/refund`, {}, cookieFor(admin));
    assert.equal(app.sent("refundStarPayment")[0].user_id, payer);
    assert.equal(await daysLeft(user), 0);
});

test("only admins can see and buy the test plan", async () => {
    const ids = async (headers = {}) => (await app.request("GET", "/plans", undefined, headers)).body.plans.map((p: any) => p.id);
    const buy = (user: any) => app.request("POST", "/invoice", { planId: "test", site: true }, cookieFor(user));
    const user = await createUser();
    const admin = await createUser({ role: "admin" });
    assert.ok(!(await ids()).includes("test") && !(await ids(cookieFor(user))).includes("test"));
    assert.ok((await ids(cookieFor(admin))).includes("test"));
    assert.equal((await buy(user)).status, 400);

    assert.equal((await buy(admin)).status, 200);
    const [invoice] = app.sent("createInvoiceLink");
    assert.deepEqual(invoice.prices.map((p: any) => p.amount), [1]);
    await app.webhook(preCheckout(invoice.payload, { total_amount: 1 }));
    assert.equal(app.sent("answerPreCheckoutQuery")[0].ok, true);
    await app.webhook(paymentUpdate(TG, invoice.payload, { total_amount: 1 }));
    assert.equal(await daysLeft(admin), 1);
});

test("Mini App and website orders are never mixed up", async () => {
    const user = await buyer();
    const site = await app.request("POST", "/invoice", { planId: "1m", site: true }, cookieFor(user));
    const mini = await app.request("POST", "/invoice", { planId: "1m" }, cookieFor(user));
    assert.notEqual(site.body.url, mini.body.url);
    const orders = await TelegramOrder.find().sort({ createdAt: 1 });
    assert.deepEqual(orders.map((o) => o.telegramId ?? null), [null, TG]);
});

test("pre-checkout accepts a correct order and activates nothing", async () => {
    const user = await buyer();
    const order = await createOrder(user, TG);
    await app.webhook(preCheckout(order.payload));
    assert.deepEqual(app.sent("answerPreCheckoutQuery"), [{ pre_checkout_query_id: "q1", ok: true }]);
    assert.equal(await daysLeft(user), 0);
});

test("pre-checkout refuses wrong amount, currency, payer, order state and unlinked accounts", async () => {
    const user = await buyer();
    const good = await createOrder(user, TG);
    const expired = await createOrder(user, TG, { expiresAt: new Date(Date.now() - 1000) });
    const paid = await createOrder(user, TG, { status: "paid" });
    const unlinked = await createOrder(await createUser(), TG);
    const bad = [
        preCheckout(good.payload, { total_amount: 1 }),
        preCheckout(good.payload, { currency: "EUR" }),
        preCheckout(good.payload, { from: { id: 999 } }),
        preCheckout("unknown"),
        preCheckout(expired.payload),
        preCheckout(paid.payload),
        preCheckout(unlinked.payload),
    ];
    for (const update of bad) await app.webhook(update);
    const answers = app.sent("answerPreCheckoutQuery");
    assert.equal(answers.length, bad.length);
    for (const a of answers) assert.ok(a.ok === false && a.error_message);
});

test("pre-checkout still answers when the database is too slow", async () => {
    const answers: any[] = [];
    const api = async (_m: string, p: any) => { answers.push(p); return true; };
    const original = TelegramOrder.findOne;
    (TelegramOrder as any).findOne = () => new Promise(() => {});
    try {
        await handleUpdate(api, preCheckout("x"), 50);
    } finally {
        (TelegramOrder as any).findOne = original;
    }
    assert.equal(answers.length, 1);
    assert.equal(answers[0].ok, false);
});

test("successful payment activates once; repeated and simultaneous events add nothing", async () => {
    const user = await buyer();
    const order = await createOrder(user, TG);
    const update = paymentUpdate(TG, order.payload);
    const results = await Promise.all(Array.from({ length: 8 }, () => app.webhook(update)));
    assert.deepEqual([...new Set(results.map((r) => r.status))], [200]);
    assert.equal((await app.webhook(update)).status, 200);
    assert.equal(await daysLeft(user), 30);
    assert.equal(await TelegramPayment.countDocuments(), 1);
    assert.equal(app.sent("sendMessage").length, 1);
});

test("remaining days are kept, and a second real charge is honoured", async () => {
    const user = await buyer({ subscriptionExpireDate: new Date(Date.now() + 10 * DAY) });
    const order = await createOrder(user, TG);
    await app.webhook(paymentUpdate(TG, order.payload));
    assert.equal(await daysLeft(user), 40);
    await app.webhook(paymentUpdate(TG, order.payload, { telegram_payment_charge_id: "charge-2" }));
    assert.equal(await daysLeft(user), 70);
});

test("a payment that arrives after the order's hour still activates", async () => {
    const user = await buyer();
    const order = await createOrder(user, TG, { expiresAt: new Date(Date.now() - 1000) });
    await app.webhook(paymentUpdate(TG, order.payload));
    assert.equal(await daysLeft(user), 30);
});

test("wrong amount, currency, payer or order is kept for review and activates nothing", async () => {
    const user = await buyer();
    const order = await createOrder(user, TG);
    const charge = (id: string, extra: object = {}) => ({ telegram_payment_charge_id: id, ...extra });
    await app.webhook(paymentUpdate(TG, order.payload, charge("a", { total_amount: 1 })));
    await app.webhook(paymentUpdate(TG, order.payload, charge("b", { currency: "EUR" })));
    await app.webhook(paymentUpdate(777, order.payload, charge("c")));
    await app.webhook(paymentUpdate(TG, "unknown", charge("d")));
    assert.equal(await daysLeft(user), 0);
    assert.equal(await TelegramPayment.countDocuments({ status: "review", activated: false }), 4);
});

test("a failed write gives 500 and no half-done activation; the retry then works", async () => {
    const user = await buyer();
    const order = await createOrder(user, TG);
    const original = User.updateOne;
    (User as any).updateOne = () => { throw new Error("db down"); };
    let res;
    try {
        res = await app.webhook(paymentUpdate(TG, order.payload));
    } finally {
        (User as any).updateOne = original;
    }
    assert.equal(res.status, 500);
    assert.equal(await TelegramPayment.countDocuments(), 0);
    assert.equal((await app.webhook(paymentUpdate(TG, order.payload))).status, 200);
    assert.equal(await daysLeft(user), 30);
});

test("a failing chat message does not make Telegram repeat the payment", async () => {
    const user = await buyer();
    const order = await createOrder(user, TG);
    app.fake.reply = (m) => { if (m === "sendMessage") throw new Error("blocked"); };
    assert.equal((await app.webhook(paymentUpdate(TG, order.payload))).status, 200);
    assert.equal(await daysLeft(user), 30);
});

const paidPurchase = async () => {
    const user = await buyer({ subscriptionExpireDate: new Date(Date.now() + 10 * DAY) });
    const order = await createOrder(user, TG);
    await app.webhook(paymentUpdate(TG, order.payload));
    const payment = await TelegramPayment.findOne();
    return { user, path: `/admin/payments/${payment!._id}/refund` };
};

test("only an admin can list or refund payments", async () => {
    const { user, path } = await paidPurchase();
    assert.equal((await app.request("POST", path)).status, 401);
    assert.equal((await app.request("POST", path, {}, cookieFor(user))).status, 403);
    assert.equal((await app.request("GET", "/admin/payments", undefined, cookieFor(user))).status, 403);
    assert.equal(app.sent("refundStarPayment").length, 0);
    const admin = await createUser({ role: "admin" });
    const list = await app.request("GET", "/admin/payments", undefined, cookieFor(admin));
    assert.equal(list.body.payments[0].user.email, user.email);
});

test("refund takes back only its own days, once, also with the refunded_payment event", async () => {
    const { user, path } = await paidPurchase();
    const admin = await createUser({ role: "admin" });
    const res = await app.request("POST", path, {}, cookieFor(admin));
    assert.equal(res.status, 200);
    assert.deepEqual(app.sent("refundStarPayment"), [{ user_id: TG, telegram_payment_charge_id: "charge-1" }]);
    assert.equal(await daysLeft(user), 10);

    await app.webhook({ message: { refunded_payment: { telegram_payment_charge_id: "charge-1" } } });
    assert.equal((await app.request("POST", path, {}, cookieFor(admin))).status, 409);
    assert.equal(await daysLeft(user), 10);
    assert.equal(app.sent("refundStarPayment").length, 1);

    // the original payment event repeated after the refund must not activate again
    const order = await TelegramOrder.findOne();
    await app.webhook(paymentUpdate(TG, order!.payload));
    assert.equal(await daysLeft(user), 10);
});

test("refund refused by Telegram changes nothing; a lost answer can be retried safely", async () => {
    const { user, path } = await paidPurchase();
    const admin = cookieFor(await createUser({ role: "admin" }));

    app.fake.reply = (m) => { if (m === "refundStarPayment") throw new BotApiError(m, 400, "CHARGE_NOT_FOUND"); };
    assert.equal((await app.request("POST", path, {}, admin)).status, 502);
    assert.equal((await TelegramPayment.findOne())!.status, "paid");
    assert.equal(await daysLeft(user), 40);

    app.fake.reply = (m) => { if (m === "refundStarPayment") throw new Error("timeout"); };
    assert.equal((await app.request("POST", path, {}, admin)).status, 502);
    assert.equal((await TelegramPayment.findOne())!.status, "refunding");

    app.fake.reply = (m) => { if (m === "refundStarPayment") throw new BotApiError(m, 400, "CHARGE_ALREADY_REFUNDED"); };
    assert.equal((await app.request("POST", path, {}, admin)).status, 200);
    assert.equal((await TelegramPayment.findOne())!.status, "refunded");
    assert.equal(await daysLeft(user), 10);
});
