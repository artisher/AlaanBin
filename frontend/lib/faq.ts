// FAQ text: shown on /faq and sent to Google as FAQPage data. Keep answers true to how the service works today.
import { TRIAL_LABEL, plans } from "@/lib/plans";

const fa = (n: number) => n.toLocaleString("fa-IR");
const priceList = plans.map((p) => `${p.title}: ${fa(p.price)} یورو`).join("، ");

export type FaqKey = "countries" | "register" | "trial" | "buy" | "payment" | "price" | "renew" | "live" | "devices" | "ads" | "request" | "password";

export const FAQ: { key: FaqKey; question: string; answer: string }[] = [
    {
        key: "countries",
        question: "الان‌بین در چه کشورهایی قابل استفاده است؟",
        answer: "الان‌بین برای کاربران سراسر دنیا در دسترس است، اما چون سرورها در اروپا هستند، کاربران اروپا بهترین کیفیت و سرعت پخش را دارند.",
    },
    {
        key: "register",
        question: "برای تماشا باید ثبت‌نام کنم؟",
        answer: "بله. برای تماشای فیلم‌ها، سریال‌ها و پخش زنده، ساخت حساب کاربری لازم است. ثبت‌نام فقط چند دقیقه طول می‌کشد.",
    },
    {
        key: "trial",
        question: "دوره‌ی رایگان چیست؟",
        answer: `با ثبت‌نام، ${TRIAL_LABEL} دسترسی کامل و رایگان به همه‌ی فیلم‌ها، سریال‌ها و پخش زنده دارید؛ بدون کارت بانکی و بدون پرداخت. دوره‌ی رایگان برای هر شماره تلفن یک بار فعال می‌شود.`,
    },
    {
        key: "buy",
        question: "چطور اشتراک تهیه کنم؟",
        answer: "وارد حساب خود شوید و در صفحه‌ی خرید اشتراک، پلن مورد نظر را با Telegram Stars بخرید؛ اشتراک بعد از پرداخت خودکار فعال می‌شود. خرید از واتساپ هم ممکن است.",
    },
    {
        key: "payment",
        question: "پرداخت چطور انجام می‌شود؟",
        answer: "با Telegram Stars مستقیم از صفحه‌ی خرید اشتراک، یا با PayPal از طریق واتساپ. برای PayPal در واتساپ پیام دهید تا اطلاعات پرداخت برایتان فرستاده شود.",
    },
    {
        key: "price",
        question: "قیمت اشتراک چقدر است؟",
        answer: `${priceList}. هر چه مدت اشتراک بیشتر باشد، هزینه‌ی ماهانه کمتر می‌شود.`,
    },
    {
        key: "renew",
        question: "اشتراک خودکار تمدید می‌شود؟",
        answer: "نه. اشتراک خودکار تمدید نمی‌شود و بدون اطلاع شما هزینه‌ای گرفته نمی‌شود. تاریخ پایان اشتراک در صفحه‌ی حساب کاربری نوشته شده و برای تمدید کافی است دوباره از صفحه‌ی خرید اشتراک بخرید.",
    },
    {
        key: "live",
        question: "کدام شبکه‌های ایرانی را می‌شود زنده دید؟",
        answer: "شبکه یک، دو، سه، ورزش، خبر، نسیم، آی‌فیلم، نمایش، پویا، تهران و شبکه استانی فارس را می‌توانید به‌صورت زنده در صفحه‌ی پخش زنده ببینید.",
    },
    {
        key: "devices",
        question: "روی چه دستگاه‌هایی کار می‌کند؟",
        answer: "روی موبایل، تبلت و کامپیوتر از طریق مرورگر کار می‌کند و روی تلویزیون‌های هوشمند هم از مرورگر تلویزیون قابل استفاده است. نیازی به نصب نرم‌افزار نیست.",
    },
    {
        key: "ads",
        question: "وسط فیلم تبلیغ پخش می‌شود؟",
        answer: "نه. در الان‌بین هیچ تبلیغی قبل یا وسط فیلم‌ها و سریال‌ها پخش نمی‌شود.",
    },
    {
        key: "request",
        question: "فیلم یا سریالی که می‌خواهم در سایت نیست؛ چه کنم؟",
        answer: "از صفحه‌ی «درخواست فیلم» اسم آن را بفرستید تا در صورت امکان به آرشیو اضافه شود.",
    },
    {
        key: "password",
        question: "رمز عبورم را فراموش کرده‌ام؛ چه کنم؟",
        answer: "در صفحه‌ی ورود روی «فراموشی رمز عبور» بزنید و ایمیلتان را وارد کنید تا لینک تغییر رمز برایتان فرستاده شود. اگر ایمیل نرسید، در واتساپ پیام دهید.",
    },
];

/** Inside Telegram subscriptions are sold with Stars only, so these answers differ there. */
export const FAQ_IN_TELEGRAM: Partial<Record<FaqKey, string>> = {
    buy: "در صفحه‌ی خرید اشتراک، پلن مورد نظر را انتخاب کنید و با Telegram Stars بپردازید. اشتراک بعد از پرداخت خودکار فعال می‌شود.",
    payment: "پرداخت داخل تلگرام فقط با Telegram Stars انجام می‌شود. برای مشکل پرداخت، در ربات دستور /paysupport را بفرستید.",
    price: "قیمت هر پلن به Stars در صفحه‌ی خرید اشتراک نوشته شده است.",
    renew: "نه. اشتراک خودکار تمدید نمی‌شود. تاریخ پایان آن در صفحه‌ی حساب کاربری نوشته شده و هر وقت خواستید می‌توانید دوباره با Stars تمدید کنید.",
    password: "در صفحه‌ی ورود روی «فراموشی رمز عبور» بزنید و ایمیلتان را وارد کنید تا لینک تغییر رمز برایتان فرستاده شود. اگر نرسید، به support@alanbin.com ایمیل بزنید.",
};

export const faqJsonLd = () => ({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
});
