import { describe, expect, it } from 'vitest';
import {
  describeDeleter,
  excludedChannelIds,
  fieldText,
  NOT_AVAILABLE,
  pickDeleter,
  quoteText,
  shouldLogChannel,
} from '../../src/modules/logging/messageLog.js';
import { makeGuildConfig } from '../helpers/fixtures.js';

const NOW = 1_000_000;
const entry = (
  o: Partial<{
    executorId: string | null;
    targetId: string;
    channelId: string;
    createdTimestamp: number;
  }>,
) => ({
  executorId: 'mod',
  targetId: 'author',
  channelId: 'chan',
  createdTimestamp: NOW - 1_000,
  ...o,
});

describe('pickDeleter', () => {
  it('finds the moderator from a recent matching audit entry', () => {
    expect(pickDeleter([entry({})], 'author', 'chan', NOW)).toEqual({
      kind: 'moderator',
      id: 'mod',
    });
  });

  it('says the author deleted it when there is no matching entry', () => {
    expect(pickDeleter([], 'author', 'chan', NOW)).toEqual({ kind: 'author', id: 'author' });
    expect(pickDeleter([entry({ channelId: 'other' })], 'author', 'chan', NOW)).toEqual({
      kind: 'author',
      id: 'author',
    });
    expect(pickDeleter([entry({ targetId: 'someone' })], 'author', 'chan', NOW)).toEqual({
      kind: 'author',
      id: 'author',
    });
  });

  it('ignores old audit entries', () => {
    expect(pickDeleter([entry({ createdTimestamp: NOW - 60_000 })], 'author', 'chan', NOW)).toEqual(
      { kind: 'author', id: 'author' },
    );
  });

  it('is unknown when the author is unknown', () => {
    expect(pickDeleter([entry({})], null, 'chan', NOW)).toEqual({ kind: 'unknown' });
  });

  it('describes each case', () => {
    expect(describeDeleter({ kind: 'moderator', id: '1' })).toBe('<@1>');
    expect(describeDeleter({ kind: 'author', id: '2' })).toBe('<@2>');
    expect(describeDeleter({ kind: 'unknown' })).toBe('Unknown');
  });
});

describe('channel exclusions', () => {
  const config = makeGuildConfig();
  const excluded = excludedChannelIds(config);

  it('does not log Board, Admin or log channels', () => {
    expect(
      shouldLogChannel(excluded, config.channels.boardOfTrustees.trusteeDiscussion, null),
    ).toBe(false);
    expect(shouldLogChannel(excluded, config.channels.boardOfTrustees.botAuditLogs, null)).toBe(
      false,
    );
    expect(shouldLogChannel(excluded, config.channels.sdkAdmins.adminChat, null)).toBe(false);
    expect(
      shouldLogChannel(excluded, config.channels.supportAndModeration.moderatorLogs, null),
    ).toBe(false);
  });

  it('does not log threads inside excluded channels', () => {
    expect(shouldLogChannel(excluded, 'thread-id', config.channels.sdkAdmins.adminChat)).toBe(
      false,
    );
  });

  it('logs public channels', () => {
    expect(shouldLogChannel(excluded, config.channels.publicCommunity.socialChat, null)).toBe(true);
  });
});

describe('fieldText', () => {
  it('handles missing, empty and long text', () => {
    expect(fieldText(null)).toBe(NOT_AVAILABLE);
    expect(fieldText('  ')).toBe('*(no text)*');
    expect(fieldText('x'.repeat(2000)).length).toBeLessThanOrEqual(1024);
    expect(fieldText('hello')).toBe('hello');
  });
});

describe('quoteText', () => {
  it('quotes every line', () => {
    expect(quoteText('one\ntwo')).toBe('> one\n> two');
  });

  it('crosses out old text', () => {
    expect(quoteText('see you at 7', true)).toBe('> ~~see you at 7~~');
  });

  it('handles missing and empty text', () => {
    expect(quoteText(null)).toBe(NOT_AVAILABLE);
    expect(quoteText('')).toBe('*(no text)*');
  });

  it('shortens very long text', () => {
    expect(quoteText('x'.repeat(5000)).length).toBeLessThan(1600);
  });
});
