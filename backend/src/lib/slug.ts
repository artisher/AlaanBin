import type { Model } from "mongoose";

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

/** Readable URL part from a title, e.g. "استخر" + 2026 -> "استخر-2026" (Persian letters are kept). */
export const makeSlug = (title: string, year?: number | null) => {
    const base =
        String(title || "")
            .normalize("NFC")
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, "-") // spaces, ZWNJ, punctuation -> "-"
            .replace(/^-+|-+$/g, "")
            .slice(0, 80)
            .replace(/-+$/g, "") || "item";
    return year ? `${base}-${year}` : base;
};

/** Gives every document without a slug a unique one. Slugs never change afterwards, so URLs stay stable. */
export async function ensureSlugs(model: Model<any>): Promise<number> {
    const missing = await model
        .find({ $or: [{ slug: { $exists: false } }, { slug: null }, { slug: "" }] })
        .select("_id title year")
        .lean<{ _id: unknown; title: string; year?: number }[]>();
    if (!missing.length) return 0;

    const taken = new Set(
        (await model.find({ slug: { $type: "string" } }).select("slug").lean<{ slug: string }[]>()).map((d) => d.slug)
    );
    for (const doc of missing) {
        const base = makeSlug(doc.title, doc.year);
        let slug = base;
        for (let i = 2; taken.has(slug) || OBJECT_ID_RE.test(slug); i++) slug = `${base}-${i}`;
        taken.add(slug);
        await model.updateOne({ _id: doc._id }, { $set: { slug } });
    }
    return missing.length;
}

/** Finds by Mongo id or by slug. */
export const keyQuery = (key: string) => (OBJECT_ID_RE.test(key) ? { _id: key } : { slug: key });
