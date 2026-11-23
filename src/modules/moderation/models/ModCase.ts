/**
 * A moderation case: one record per action (warning, timeout, kick, ban …).
 *
 * Data minimisation: Discord IDs only (no names, no emails, no message text).
 * Records are deleted automatically on `deleteAt` (retention set in settings.ts).
 */
import { model, Schema } from 'mongoose';

export const CASE_TYPES = [
  'warn',
  'timeout',
  'untimeout',
  'kick',
  'ban',
  'unban',
  'purge',
] as const;
export type CaseType = (typeof CASE_TYPES)[number];

export interface ModCaseDoc {
  caseNumber: number;
  type: CaseType;
  /** The member the action was taken against (absent for purge without a user). */
  targetId: string | null;
  moderatorId: string;
  reason: string;
  /** Timeout length in minutes. */
  durationMinutes: number | null;
  /** Purge: how many messages were deleted, and where. */
  messageCount: number | null;
  channelId: string | null;
  /** Was the member told by DM? */
  dmDelivered: boolean | null;
  status: 'active' | 'revoked';
  revokedBy: string | null;
  revokedAt: Date | null;
  revokeReason: string | null;
  createdAt: Date;
  /** Automatic deletion date (MongoDB TTL index). */
  deleteAt: Date;
}

const discordId = { type: String, match: /^\d{17,20}$/ };

const schema = new Schema<ModCaseDoc>(
  {
    caseNumber: { type: Number, required: true, unique: true, min: 1 },
    type: { type: String, required: true, enum: CASE_TYPES },
    targetId: { ...discordId, default: null },
    moderatorId: { ...discordId, required: true },
    reason: { type: String, required: true, trim: true, minlength: 3, maxlength: 500 },
    durationMinutes: { type: Number, default: null, min: 1 },
    messageCount: { type: Number, default: null, min: 0 },
    channelId: { ...discordId, default: null },
    dmDelivered: { type: Boolean, default: null },
    status: { type: String, enum: ['active', 'revoked'], default: 'active' },
    revokedBy: { ...discordId, default: null },
    revokedAt: { type: Date, default: null },
    revokeReason: { type: String, default: null, maxlength: 500 },
    createdAt: { type: Date, required: true, default: () => new Date() },
    deleteAt: { type: Date, required: true },
  },
  { versionKey: false },
);

schema.index({ targetId: 1, createdAt: -1 });
// TTL: MongoDB deletes each record once `deleteAt` has passed.
schema.index({ deleteAt: 1 }, { expireAfterSeconds: 0 });

export const ModCase = model<ModCaseDoc>('ModCase', schema);
