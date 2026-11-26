import { describe, expect, it } from 'vitest';
import { settings } from '../../src/config/settings.js';
import {
  countActiveWarnings,
  createCase,
  getCase,
  listCases,
  revokeWarning,
} from '../../src/modules/moderation/services/caseService.js';
import { useMemoryDatabase } from '../helpers/memoryDb.js';

useMemoryDatabase();

const MOD = '100000000000000001';
const MEMBER = '100000000000000002';
const DAY = 24 * 60 * 60 * 1000;

describe('caseService', () => {
  it('numbers cases 1, 2, 3 …', async () => {
    const a = await createCase({
      type: 'warn',
      targetId: MEMBER,
      moderatorId: MOD,
      reason: 'first',
    });
    const b = await createCase({
      type: 'timeout',
      targetId: MEMBER,
      moderatorId: MOD,
      reason: 'second',
      durationMinutes: 10,
    });
    expect([a.caseNumber, b.caseNumber]).toEqual([1, 2]);
  });

  it('sets the automatic deletion date from settings', async () => {
    const now = new Date('2026-10-22T12:00:00Z');
    const doc = await createCase(
      { type: 'warn', targetId: MEMBER, moderatorId: MOD, reason: 'x x x' },
      now,
    );
    expect(doc.deleteAt.getTime() - now.getTime()).toBe(
      settings.moderation.caseRetentionDays * DAY,
    );
  });

  it('counts only active, recent warnings', async () => {
    const now = new Date();
    const old = new Date(now.getTime() - (settings.moderation.warningActiveDays + 1) * DAY);
    await createCase({ type: 'warn', targetId: MEMBER, moderatorId: MOD, reason: 'recent' }, now);
    await createCase({ type: 'warn', targetId: MEMBER, moderatorId: MOD, reason: 'too old' }, old);
    const cancelled = await createCase(
      { type: 'warn', targetId: MEMBER, moderatorId: MOD, reason: 'cancelled' },
      now,
    );
    await revokeWarning(cancelled.caseNumber, MOD, 'mistake');
    await createCase(
      {
        type: 'timeout',
        targetId: MEMBER,
        moderatorId: MOD,
        reason: 'not a warning',
        durationMinutes: 5,
      },
      now,
    );

    expect(await countActiveWarnings(MEMBER, now)).toBe(1);
  });

  it('cancels a warning once, and records who cancelled it', async () => {
    const doc = await createCase({
      type: 'warn',
      targetId: MEMBER,
      moderatorId: MOD,
      reason: 'oops',
    });
    const revoked = await revokeWarning(doc.caseNumber, MOD, 'given by mistake');
    expect(revoked.status).toBe('revoked');
    expect(revoked.revokeReason).toBe('given by mistake');
    await expect(revokeWarning(doc.caseNumber, MOD, 'again')).rejects.toThrow(/already cancelled/);
  });

  it('refuses to cancel something that is not a warning', async () => {
    const doc = await createCase({
      type: 'kick',
      targetId: MEMBER,
      moderatorId: MOD,
      reason: 'kick',
    });
    await expect(revokeWarning(doc.caseNumber, MOD, 'no')).rejects.toThrow(/not a warning/);
  });

  it('lists history newest first and reports missing cases', async () => {
    await createCase(
      { type: 'warn', targetId: MEMBER, moderatorId: MOD, reason: 'one' },
      new Date(1_000),
    );
    await createCase(
      { type: 'warn', targetId: MEMBER, moderatorId: MOD, reason: 'two' },
      new Date(2_000),
    );
    expect((await listCases(MEMBER)).map((c) => c.reason)).toEqual(['two', 'one']);
    await expect(getCase(999)).rejects.toThrow(/does not exist/);
  });

  it('rejects invalid data', async () => {
    await expect(
      createCase({ type: 'warn', targetId: 'not-an-id', moderatorId: MOD, reason: 'valid' }),
    ).rejects.toThrow();
    await expect(
      createCase({ type: 'warn', targetId: MEMBER, moderatorId: MOD, reason: 'x' }),
    ).rejects.toThrow();
  });
});
