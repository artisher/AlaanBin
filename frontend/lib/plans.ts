// Single source for prices: used by /subscription and the pricing section on the landing page.

export const WHATSAPP_NUMBER = "4367761821284";
export const WHATSAPP_DISPLAY = "+43 677 618 21284";
export const MONTHLY_PRICE = 5;
export const TRIAL_DAYS: number = 1; // keep in step with TRIAL_DAYS in backend/.env
/** "۲۴ ساعت" for a one-day trial, otherwise "N روز" */
export const TRIAL_LABEL = TRIAL_DAYS === 1 ? "۲۴ ساعت" : `${TRIAL_DAYS.toLocaleString("fa-IR")} روز`;
/** main button of the landing page */
export const LANDING_CTA = `${TRIAL_LABEL} رایگان امتحان کن`;
export const TRIAL_CTA = `امتحان ${TRIAL_LABEL} رایگان`;

export type Plan = {
    id: string;
    months: number;
    title: string;
    price: number;
    desc: string;
    /** short line for the landing page cards */
    tagline: string;
    badge?: string;
    popular?: boolean;
};

export const plans: Plan[] = [
    { id: "1m", months: 1, title: "اشتراک ۱ ماهه", price: 5, desc: "دسترسی کامل به تمام فیلم‌ها، سریال‌ها و پخش زنده به مدت یک ماه", tagline: "برای شروع" },
    { id: "3m", months: 3, title: "اشتراک ۳ ماهه", price: 14, desc: "به‌صرفه‌ترین انتخاب برای اکثر کاربران", tagline: "انتخاب بیشتر کاربران", popular: true, badge: "محبوب‌ترین" },
    { id: "6m", months: 6, title: "اشتراک ۶ ماهه", price: 27, desc: "هزینه‌ی ماهانه‌ی کمتر برای تماشای بی‌وقفه", tagline: "ماهانه ارزان‌تر" },
    { id: "12m", months: 12, title: "اشتراک ۱ ساله", price: 45, desc: "بیشترین تخفیف؛ یک سال کامل با کمترین هزینه‌ی ماهانه", tagline: "بیشترین صرفه‌جویی", badge: "بیشترین تخفیف" },
];

export const fa = (n: number, digits = 0) =>
    n.toLocaleString("fa-IR", { minimumFractionDigits: 0, maximumFractionDigits: digits });

export const perMonth = (p: Plan) => p.price / p.months;
export const saving = (p: Plan) => MONTHLY_PRICE * p.months - p.price;
export const discountPercent = (p: Plan) => Math.round((saving(p) / (MONTHLY_PRICE * p.months)) * 100);

export const waLink = (text?: string) =>
    `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const planWhatsAppText = (p: Plan) => `سلام، می‌خواهم ${p.title} الان‌بین (${p.price} یورو) را تهیه کنم.`;

export const durationLabel = (p: Plan) => (p.months === 12 ? "۱ ساله" : `${fa(p.months)} ماهه`);
