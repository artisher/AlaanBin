/** Telegram Stars prices. The server is the only source: the client just sends a plan id. */
export type StarPlan = { id: string; title: string; days: number; stars: number };

export const STAR_PLANS: readonly StarPlan[] = [
    { id: "1m", title: "اشتراک ۱ ماهه", days: 30, stars: 250 },
    { id: "3m", title: "اشتراک ۳ ماهه", days: 90, stars: 700 },
    { id: "6m", title: "اشتراک ۶ ماهه", days: 180, stars: 1350 },
    { id: "12m", title: "اشتراک ۱ ساله", days: 365, stars: 2250 },
];

/** Cheapest real payment Telegram allows, to test the whole flow. Only admins can see or buy it. */
export const TEST_PLAN: StarPlan = { id: "test", title: "پلن تست ۱ روزه", days: 1, stars: 1 };

export const plansFor = (role?: string | null) => (role === "admin" ? [TEST_PLAN, ...STAR_PLANS] : STAR_PLANS);

export const findPlan = (id: unknown) => [TEST_PLAN, ...STAR_PLANS].find((p) => p.id === id);
