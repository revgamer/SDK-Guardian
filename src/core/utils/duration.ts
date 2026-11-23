/**
 * Parse durations like "30m", "2h", "1d", "1w" or "1h30m" into minutes.
 */
const UNIT_MINUTES: Record<string, number> = { m: 1, h: 60, d: 1440, w: 10080 };

export function parseDuration(input: string): number | null {
  const text = input.trim().toLowerCase().replace(/\s+/g, '');
  if (!/^(\d+[mhdw])+$/.test(text)) return null;

  let total = 0;
  for (const match of text.matchAll(/(\d+)([mhdw])/g)) {
    const amount = Number(match[1]);
    const unit = UNIT_MINUTES[match[2] ?? ''];
    if (unit === undefined) return null;
    total += amount * unit;
  }
  return total > 0 ? total : null;
}

/** Turn minutes into readable text, e.g. 1530 → "1 day 1 hour 30 minutes". */
export function formatDuration(minutes: number): string {
  const parts: string[] = [];
  let rest = minutes;
  for (const [unit, size] of [
    ['day', 1440],
    ['hour', 60],
    ['minute', 1],
  ] as const) {
    const amount = Math.floor(rest / size);
    if (amount > 0) {
      parts.push(`${amount} ${unit}${amount === 1 ? '' : 's'}`);
      rest -= amount * size;
    }
  }
  return parts.join(' ') || '0 minutes';
}
