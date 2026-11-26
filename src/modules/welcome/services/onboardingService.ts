/**
 * Business rules for setting names and agreeing to the rules.
 */
import { MemberOnboarding } from '../models/MemberOnboarding.js';
import { RulesVersion } from '../models/RulesVersion.js';

/** The current rules version. Version 1 until an Admin publishes a new one. */
export async function getCurrentRulesVersion(): Promise<number> {
  const latest = await RulesVersion.findOne().sort({ version: -1 }).lean();
  return latest?.version ?? 1;
}

export async function publishRulesVersion(publishedBy: string, note: string): Promise<number> {
  const next = (await getCurrentRulesVersion()) + 1;
  await RulesVersion.create({ version: next, publishedAt: new Date(), publishedBy, note });
  return next;
}

export async function markNameSet(userId: string, at = new Date()): Promise<void> {
  await MemberOnboarding.updateOne({ userId }, { $set: { nameSetAt: at } }, { upsert: true });
}

export async function hasSetName(userId: string): Promise<boolean> {
  const doc = await MemberOnboarding.findOne({ userId }, { nameSetAt: 1 }).lean();
  return doc?.nameSetAt != null;
}

export async function hasAcceptedVersion(userId: string, version: number): Promise<boolean> {
  const doc = await MemberOnboarding.exists({ userId, 'acceptances.version': version });
  return doc !== null;
}

/** Record agreement. Returns false if this version was already agreed. */
export async function recordAcceptance(
  userId: string,
  version: number,
  at = new Date(),
): Promise<boolean> {
  const result = await MemberOnboarding.updateOne(
    { userId, 'acceptances.version': { $ne: version } },
    { $push: { acceptances: { version, acceptedAt: at } } },
  );
  return result.modifiedCount === 1;
}

export async function countAccepted(version: number): Promise<number> {
  return MemberOnboarding.countDocuments({ 'acceptances.version': version });
}

/**
 * Delete a person's name/agreement record (when they leave or are kicked).
 * If they come back, they start again: set name, then agree.
 * Returns true if a record was deleted.
 */
export async function deleteOnboarding(userId: string): Promise<boolean> {
  const result = await MemberOnboarding.deleteOne({ userId });
  return result.deletedCount === 1;
}
