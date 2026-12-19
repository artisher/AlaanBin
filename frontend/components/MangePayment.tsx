"use client";

import { useCallback, useEffect, useState } from "react";
import { errorText, telegramApi } from "@/lib/telegram";

type Payment = {
    _id: string;
    chargeId: string;
    user?: { fullName: string; email: string } | null;
    telegramId: number;
    planId?: string;
    days?: number;
    stars: number;
    status: "paid" | "review" | "refunding" | "refunded";
    reviewReason?: string;
    createdAt: string;
};

const STATUS = {
    paid: { label: "پرداخت شده", className: "bg-green-500/15 text-green-400" },
    review: { label: "نیاز به بررسی", className: "bg-yellow-500/15 text-yellow-300" },
    refunding: { label: "بازپرداخت نامشخص", className: "bg-orange-500/15 text-orange-300" },
    refunded: { label: "بازپرداخت شده", className: "bg-gray-500/20 text-gray-300" },
};

export const MangePayment = () => {
    const [payments, setPayments] = useState<Payment[] | null>(null);
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState<string | null>(null);

    const load = useCallback(
        () =>
            telegramApi<{ payments: Payment[] }>("/admin/payments")
                .then((data) => setPayments(data.payments))
                .catch((err) => setMessage(errorText(err))),
        []
    );

    useEffect(() => {
        void load();
    }, [load]);

    const refund = async (payment: Payment) => {
        const who = payment.user?.email ?? `Telegram ${payment.telegramId}`;
        const days = payment.status !== "review" && payment.days ? ` و ${payment.days} روز از اشتراک کم می‌شود` : "";
        if (!window.confirm(`${payment.stars} Stars به ${who} برگردانده شود؟ این کار قابل برگشت نیست${days}.`)) return;

        setBusy(payment._id);
        setMessage("");
        try {
            const result = await telegramApi<{ message: string }>(`/admin/payments/${payment._id}/refund`, {
                method: "POST",
                body: {},
            });
            setMessage(result.message);
        } catch (err) {
            setMessage(errorText(err));
        }
        await load();
        setBusy(null);
    };

    return (
        <div className="space-y-4">
            {message && (
                <p role="status" className="rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-sm text-white">
                    {message}
                </p>
            )}
            {!payments && !message && <p className="text-gray-400">در حال دریافت پرداخت‌ها...</p>}
            {payments?.length === 0 && <p className="text-gray-400">هنوز پرداختی با Telegram Stars ثبت نشده است.</p>}
            {!!payments?.length && (
                <div className="overflow-x-auto rounded-xl border border-gray-700">
                    <table className="w-full min-w-[760px] text-right text-sm text-gray-200">
                        <thead className="bg-gray-800 text-gray-400">
                            <tr>
                                {["تاریخ", "کاربر", "پلن", "Stars", "وضعیت", ""].map((h) => (
                                    <th key={h} className="px-4 py-3 font-medium">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map((p) => (
                                <tr key={p._id} className="border-t border-gray-700">
                                    <td className="whitespace-nowrap px-4 py-3">
                                        {new Date(p.createdAt).toLocaleString("fa-IR-u-ca-gregory", { dateStyle: "medium", timeStyle: "short" })}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div>{p.user?.fullName ?? "—"}</div>
                                        <div className="text-xs text-gray-500" dir="ltr">
                                            {p.user?.email ?? `Telegram ${p.telegramId}`}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">{p.days ? `${p.days.toLocaleString("fa-IR")} روز` : "—"}</td>
                                    <td className="px-4 py-3 tabular-nums">{p.stars.toLocaleString("fa-IR")}</td>
                                    <td className="px-4 py-3">
                                        <span className={`whitespace-nowrap rounded px-2 py-1 text-xs ${STATUS[p.status].className}`}>
                                            {STATUS[p.status].label}
                                        </span>
                                        {p.reviewReason && (
                                            <div className="mt-1 text-xs text-gray-500" dir="ltr">
                                                {p.reviewReason}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        {p.status !== "refunded" && (
                                            <button
                                                type="button"
                                                onClick={() => refund(p)}
                                                disabled={!!busy}
                                                className="cursor-pointer rounded-lg border border-red-500/40 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                                            >
                                                {busy === p._id ? "صبر کنید..." : "بازپرداخت"}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};
