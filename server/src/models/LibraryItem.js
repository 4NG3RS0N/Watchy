import mongoose from 'mongoose';

const libraryItemSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tmdbId: { type: Number, required: true },
    mediaType: { type: String, enum: ['movie', 'tv'], required: true },
    status: { type: String, enum: ['watchlist', 'watching', 'watched'], default: 'watchlist' },
    season: { type: Number, default: 1, min: 0 },
    episode: { type: Number, default: 1, min: 0 },
    progress: { type: Number, default: 0, min: 0, max: 1 },
    positionSeconds: { type: Number, default: 0, min: 0 },
    title: { type: String, required: true, maxlength: 300 },
    posterPath: { type: String, default: null },
    rating: { type: Number, default: null },
    year: { type: String, default: null },
  },
  { timestamps: true, versionKey: false }
);

libraryItemSchema.index({ userId: 1, tmdbId: 1, mediaType: 1 }, { unique: true });
libraryItemSchema.index({ userId: 1, status: 1, updatedAt: -1 });

libraryItemSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.userId;
    return ret;
  },
});

export const LibraryItem = mongoose.model('LibraryItem', libraryItemSchema);
