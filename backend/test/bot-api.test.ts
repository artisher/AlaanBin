import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { BotApiError, callBotApi } from "../src/telegram/bot-api";

process.env.TELEGRAM_BOT_TOKEN = "123456:SECRET-PART";
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const answer = (body: object) => new Response(JSON.stringify(body));
const mock = (fn: (call: number, init: RequestInit) => Promise<Response>) => {
    let calls = 0;
    globalThis.fetch = ((_url: string, init: RequestInit) => fn(++calls, init)) as typeof fetch;
    return () => calls;
};

test("one network hiccup is retried", async () => {
    const calls = mock(async (n) => {
        if (n === 1) throw new TypeError("fetch failed");
        return answer({ ok: true, result: 7 });
    });
    assert.equal(await callBotApi("getMe", {}), 7);
    assert.equal(calls(), 2);
});

test("gives up after the second failure without leaking the token", async () => {
    const calls = mock(async () => { throw new TypeError("bad url bot123456:SECRET-PART"); });
    await assert.rejects(callBotApi("getMe", {}), (e: Error) => !(e instanceof BotApiError) && !String(e.stack).includes("SECRET-PART"));
    assert.equal(calls(), 2);
});

test("the time limit covers both attempts, and a clear no is not retried", async () => {
    const slow = mock((_n, init) => new Promise((_r, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason))));
    const start = Date.now();
    // keeps the process alive while only the (unref'd) abort timer is pending
    const alive = setInterval(() => {}, 20);
    await assert.rejects(callBotApi("getMe", {}, 100));
    clearInterval(alive);
    assert.ok(Date.now() - start < 1000);
    assert.equal(slow(), 1);

    const no = mock(async () => answer({ ok: false, error_code: 400, description: "CHARGE_NOT_FOUND" }));
    await assert.rejects(callBotApi("refundStarPayment", {}), BotApiError);
    assert.equal(no(), 1);
});
