// SEO text for the Iranian live channels only (foreign channels are deliberately left without it).

export type IranLiveInfo = {
    /** how people search for it, e.g. "شبکه سه" */
    name: string;
    about: string;
};

export const IRAN_LIVE: Record<string, IranLiveInfo> = {
    tv1: { name: "شبکه یک", about: "شبکه یک سیما، قدیمی‌ترین شبکه‌ی تلویزیون ایران، با اخبار، سریال‌ها و برنامه‌های عمومی." },
    tv2: { name: "شبکه دو", about: "شبکه دو سیما، با سریال‌ها، برنامه‌های فرهنگی، خانوادگی و کودک." },
    tv3: { name: "شبکه سه", about: "شبکه سه سیما، با سریال‌های پربیننده، مسابقه‌ها و پخش ورزشی." },
    varzesh: { name: "شبکه ورزش", about: "شبکه ورزش سیما، با پخش مسابقه‌های فوتبال، والیبال و رشته‌های دیگر و برنامه‌های ورزشی." },
    irinn: { name: "شبکه خبر", about: "شبکه خبر سیما، با پخش خبر و گزارش در طول شبانه‌روز." },
    nasim: { name: "شبکه نسیم", about: "شبکه نسیم، شبکه‌ی سرگرمی و طنز سیما، با برنامه‌های شاد و سریال‌های کمدی." },
    ifilm: { name: "شبکه آی فیلم", about: "شبکه آی‌فیلم، با پخش فیلم‌ها و سریال‌های ایرانی در طول روز." },
    namayesh: { name: "شبکه نمایش", about: "شبکه نمایش، با پخش فیلم‌های سینمایی ایرانی و خارجی در طول شبانه‌روز." },
    pooya: { name: "شبکه پویا", about: "شبکه پویا، شبکه‌ی کودک و نوجوان سیما، با کارتون و برنامه‌های کودک." },
    tehran: { name: "شبکه تهران", about: "شبکه تهران، شبکه‌ی استانی تهران، با اخبار و برنامه‌های شهری و سرگرمی." },
    fars: { name: "شبکه استانی فارس", about: "شبکه استانی فارس، با برنامه‌ها و اخبار استان فارس و شیراز." },
};

export const iranLiveTitle = (info: IranLiveInfo) => `پخش زنده ${info.name} | تماشای آنلاین ${info.name}`;

export const iranLiveDescription = (info: IranLiveInfo) =>
    `تماشای پخش زنده ${info.name} به‌صورت آنلاین در خارج از کشور، بدون ماهواره و با کیفیت بالا؛ روی موبایل، کامپیوتر و تلویزیون در الان‌بین.`;
