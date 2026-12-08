import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const watchPartySchema = new mongoose.Schema(
  {
    /** Short invite code used in /party/:code. Unique across all parties. */
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    participants: { type: [participantSchema], default: [] },
    tmdbId: { type: Number, required: true },
    mediaType: { type: String, enum: ['movie', 'tv'], required: true },
    title: { type: String, required: true, maxlength: 300 },
    posterPath: { type: String, default: null },
    rating: { type: Number, default: null },
    year: { type: String, default: null },
    /** Only set for TV parties; identifies the shared episode. */
    season: { type: Number, default: null },
    episode: { type: Number, default: null },
    status: { type: String, enum: ['open', 'ended'], default: 'open' },
  },
  { timestamps: true, versionKey: false }
);

watchPartySchema.index({ host: 1, createdAt: -1 });
// Invite codes should not live forever: a week after the last change the party is dropped.
watchPartySchema.index({ updatedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 7 });

export const WatchParty = mongoose.model('WatchParty', watchPartySchema);
