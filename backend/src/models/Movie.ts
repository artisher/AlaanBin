import mongoose from 'mongoose';

const movieSchema = new mongoose.Schema({

  title: { type: String, required: true },
  /** readable URL part, set by ensureSlugs() */
  slug: { type: String, index: true },
  aliases: {
    type: [String],
    default: []
  },
  description: String,

  poster: String,

  videoUrl: {
    type: String,
    required: true
  },
  heroImage: String,
  rating: { type: Number, min: 0, max: 10 },

  topWeek: { type: Boolean, default: false },

  genre: [String],

  year: Number,

  product: String,

  duration: Number,



});

export const Movie = mongoose.model('Movie', movieSchema);