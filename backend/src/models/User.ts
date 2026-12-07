import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true },

  phoneNumber: { type: String, required: true },

  email: { type: String, required: true, unique: true },

  password: { type: String, required: true },

  role: {
    type: String,
    enum: ["admin", "user"],
    default: "user"
  },

  hasActiveSubscription: {
    type: Boolean,
    default: false
  },

  signUpDate: {
    type: Date,
    default: Date.now
  },

  subscriptionExpireDate: Date,

  // set when the automatic free trial was granted at sign-up
  trialStartedAt: Date,

  // bumped on password change so older login tokens stop working
  tokenVersion: { type: Number, default: 0 },

  // password reset by email (only the SHA-256 hash of the token is stored)
  resetPasswordTokenHash: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },

  favoriteTitle: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie"
    }
  ],
  favorites: [
    {
      contentId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
      },
      contentType: {
        type: String,
        enum: ["movie", "series"],
        required: true,
      },
    },
  ],
  country: String,

  city: String
});

export const User = mongoose.model('User', userSchema);
