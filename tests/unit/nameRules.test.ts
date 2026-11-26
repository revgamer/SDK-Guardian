import { describe, expect, it } from 'vitest';
import { buildNickname } from '../../src/modules/welcome/nameRules.js';

const ok = (first: string, last: string) => {
  const result = buildNickname(first, last);
  if (!result.ok) throw new Error(result.error);
  return result.nickname;
};

describe('buildNickname', () => {
  it('joins first name and surname', () => {
    expect(ok('Jamie', 'Mackenzie')).toBe('Jamie Mackenzie');
  });

  it('tidies spaces', () => {
    expect(ok('  Jamie ', ' Mackenzie  ')).toBe('Jamie Mackenzie');
  });

  it('fixes all lower case and ALL CAPS', () => {
    expect(ok('jamie', 'mackenzie')).toBe('Jamie Mackenzie');
    expect(ok('JAMIE', "O'NEILL")).toBe("Jamie O'Neill");
  });

  it('keeps mixed case like McDonald', () => {
    expect(ok('Ewan', 'McDonald')).toBe('Ewan McDonald');
  });

  it('allows hyphens, apostrophes and accents', () => {
    expect(ok('Mary-Jane', 'O’Neill')).toBe("Mary-Jane O'Neill");
    expect(ok('Seán', 'Ó Briain')).toBe('Seán Ó Briain');
  });

  it.each([
    ['', 'Smith'],
    ['Jamie', ''],
    ['J4mie', 'Smith'],
    ['Jamie', '@everyone'],
    ['Jamie', 'Smith--Jones'],
    ['-Jamie', 'Smith'],
  ])('rejects "%s" "%s"', (first, last) => {
    expect(buildNickname(first, last).ok).toBe(false);
  });

  it('marks normal names as not shortened', () => {
    const result = buildNickname('Jamie', 'Mackenzie');
    expect(result.ok && result.shortened).toBe(false);
  });

  it('drops extra first names when the full name is too long', () => {
    const result = buildNickname('Mary Anne Louise', 'Featherstonehaugh');
    expect(result).toEqual({ ok: true, nickname: 'Mary Featherstonehaugh', shortened: true });
  });

  it('uses the surname initial when still too long', () => {
    const result = buildNickname('Alexandrina', 'Featherstonehaugh-Wolstenholme');
    expect(result).toEqual({ ok: true, nickname: 'Alexandrina F.', shortened: true });
  });

  it('keeps accented initials', () => {
    const result = buildNickname('Bartholomew', 'Ó Briain-Featherstonehaugh-Smith');
    expect(result.ok && result.nickname).toBe('Bartholomew Ó.');
  });

  it('checks staff words in the full name before shortening', () => {
    expect(buildNickname('Alexandrina', 'Trustee-Featherstonehaugh-Wolst').ok).toBe(false);
  });

  it('never returns a name over 32 characters', () => {
    const result = buildNickname('Abcdefghijklmnopqrstuvwxyzabcd', 'Smith-Jones-Wolstenholme');
    if (result.ok) expect(result.nickname.length).toBeLessThanOrEqual(32);
    else expect(result.error).toMatch(/first name/);
  });

  it('rejects staff and bot words', () => {
    expect(buildNickname('Admin', 'Smith').ok).toBe(false);
    expect(buildNickname('Jamie', 'Trustee').ok).toBe(false);
    expect(buildNickname('SDK', 'Guardian').ok).toBe(false);
  });

  it('does not block names that only contain a staff word inside them', () => {
    expect(ok('Modestas', 'Botham')).toBe('Modestas Botham');
  });
});
