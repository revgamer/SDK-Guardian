import { describe, expect, it } from 'vitest';
import { formatDuration, parseDuration } from '../../src/core/utils/duration.js';

describe('parseDuration', () => {
  it.each([
    ['10m', 10],
    ['2h', 120],
    ['1d', 1440],
    ['1w', 10080],
    ['1h30m', 90],
    ['1D 2H', 1560],
  ])('%s → %i minutes', (input, minutes) => {
    expect(parseDuration(input)).toBe(minutes);
  });

  it.each(['', 'ten minutes', '10', '5x', '0m', '-5m'])('rejects "%s"', (input) => {
    expect(parseDuration(input)).toBeNull();
  });
});

describe('formatDuration', () => {
  it('formats readable text', () => {
    expect(formatDuration(1)).toBe('1 minute');
    expect(formatDuration(90)).toBe('1 hour 30 minutes');
    expect(formatDuration(10080)).toBe('7 days');
  });
});
