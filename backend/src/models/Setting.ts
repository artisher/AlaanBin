import mongoose from "mongoose";

/** Small site-wide values, one document per key. */
const settingSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    value: mongoose.Schema.Types.Mixed,
});

export const Setting = mongoose.model("Setting", settingSchema);
