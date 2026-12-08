import mongoose from 'mongoose';

const watchEventSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tmdbId: { type: Number, required: true },
    mediaType: { type: String, enum: ['movie', 'tv'], required: true },
    title: { type: String, required: true, maxlength: 300 },
    posterPath: { type: String, default: null },
    season: { type: Number, default: null },
    episode: { type: Number, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

watchEventSchema.index({ userId: 1, createdAt: -1 });

watchEventSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.userId;
    return ret;
  },
});

export const WatchEvent = mongoose.model('WatchEvent', watchEventSchema);

/** Keep only the newest `limit` history entries for a user. */
export async function trimHistory(userId, limit = 100) {
  const ids = await WatchEvent.find({ userId })
    .sort({ createdAt: -1 })
    .skip(limit)
    .select('_id')
    .lean();
  if (ids.length) {
    await WatchEvent.deleteMany({ _id: { $in: ids.map((doc) => doc._id) } });
  }
}
