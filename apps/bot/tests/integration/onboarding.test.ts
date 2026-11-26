import { describe, expect, it } from 'vitest';
import {
  countAccepted,
  deleteOnboarding,
  getCurrentRulesVersion,
  hasAcceptedVersion,
  hasSetName,
  markNameSet,
  publishRulesVersion,
  recordAcceptance,
} from '../../src/modules/welcome/services/onboardingService.js';
import { useMemoryDatabase } from '../helpers/memoryDb.js';

useMemoryDatabase();

const USER = '100000000000000003';
const ADMIN = '100000000000000004';

describe('onboardingService', () => {
  it('requires the name to be set before agreeing', async () => {
    expect(await hasSetName(USER)).toBe(false);
    await markNameSet(USER);
    expect(await hasSetName(USER)).toBe(true);
  });

  it('starts at rules version 1 and increases when published', async () => {
    expect(await getCurrentRulesVersion()).toBe(1);
    expect(await publishRulesVersion(ADMIN, 'Added photo consent rule')).toBe(2);
    expect(await getCurrentRulesVersion()).toBe(2);
  });

  it('records each version only once', async () => {
    await markNameSet(USER);
    expect(await recordAcceptance(USER, 1)).toBe(true);
    expect(await recordAcceptance(USER, 1)).toBe(false);
    expect(await hasAcceptedVersion(USER, 1)).toBe(true);
    expect(await hasAcceptedVersion(USER, 2)).toBe(false);

    expect(await recordAcceptance(USER, 2)).toBe(true);
    expect(await countAccepted(2)).toBe(1);
  });

  it('deletes the record when someone leaves, so they start again', async () => {
    await markNameSet(USER);
    await recordAcceptance(USER, 1);
    expect(await deleteOnboarding(USER)).toBe(true);
    expect(await hasSetName(USER)).toBe(false);
    expect(await hasAcceptedVersion(USER, 1)).toBe(false);
    expect(await deleteOnboarding(USER)).toBe(false);
  });
});
