/**
 * Creating and reading moderation cases.
 */
import { settings } from '../../../config/settings.js';
import { nextSequence } from '../../../core/database/models/Counter.js';
import { NotFoundError, ValidationError } from '../../../core/errors/AppError.js';
import { ModCase, type CaseType, type ModCaseDoc } from '../models/ModCase.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface NewCase {
  type: CaseType;
  targetId?: string | null;
  moderatorId: string;
  reason: string;
  durationMinutes?: number | null;
  messageCount?: number | null;
  channelId?: string | null;
  dmDelivered?: boolean | null;
}

export async function createCase(input: NewCase, now = new Date()): Promise<ModCaseDoc> {
  const caseNumber = await nextSequence('modCase');
  const doc = await ModCase.create({
    caseNumber,
    type: input.type,
    targetId: input.targetId ?? null,
    moderatorId: input.moderatorId,
    reason: input.reason,
    durationMinutes: input.durationMinutes ?? null,
    messageCount: input.messageCount ?? null,
    channelId: input.channelId ?? null,
    dmDelivered: input.dmDelivered ?? null,
    createdAt: now,
    deleteAt: new Date(now.getTime() + settings.moderation.caseRetentionDays * DAY_MS),
  });
  return doc.toObject();
}

export async function setDmDelivered(caseNumber: number, delivered: boolean): Promise<void> {
  await ModCase.updateOne({ caseNumber }, { $set: { dmDelivered: delivered } });
}

export async function getCase(caseNumber: number): Promise<ModCaseDoc> {
  const doc = await ModCase.findOne({ caseNumber }).lean();
  if (doc === null)
    throw new NotFoundError(`Case #${caseNumber} does not exist (it may have expired).`);
  return doc;
}

export async function listCases(targetId: string, limit = 25): Promise<ModCaseDoc[]> {
  return ModCase.find({ targetId }).sort({ createdAt: -1 }).limit(limit).lean();
}

/** A warning is "active" if not cancelled and younger than warningActiveDays. */
export function isActiveWarning(doc: ModCaseDoc, now = new Date()): boolean {
  const cutoff = now.getTime() - settings.moderation.warningActiveDays * DAY_MS;
  return doc.type === 'warn' && doc.status === 'active' && doc.createdAt.getTime() > cutoff;
}

export async function countActiveWarnings(targetId: string, now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - settings.moderation.warningActiveDays * DAY_MS);
  return ModCase.countDocuments({
    targetId,
    type: 'warn',
    status: 'active',
    createdAt: { $gt: cutoff },
  });
}

export async function revokeWarning(
  caseNumber: number,
  revokedBy: string,
  reason: string,
  now = new Date(),
): Promise<ModCaseDoc> {
  const existing = await getCase(caseNumber);
  if (existing.type !== 'warn') throw new ValidationError(`Case #${caseNumber} is not a warning.`);
  if (existing.status === 'revoked')
    throw new ValidationError(`Case #${caseNumber} is already cancelled.`);

  const updated = await ModCase.findOneAndUpdate(
    { caseNumber, status: 'active' },
    { $set: { status: 'revoked', revokedBy, revokedAt: now, revokeReason: reason } },
    { returnDocument: 'after' },
  ).lean();
  if (updated === null) throw new ValidationError(`Case #${caseNumber} is already cancelled.`);
  return updated;
}
