/**
 * Rules for "Set your name" (First name + Surname).
 * Pure functions — no Discord or database — so they are easy to test.
 */

/** Discord's nickname limit. */
export const MAX_NICKNAME_LENGTH = 32;
export const MAX_PART_LENGTH = 30;

/** Words that could make someone look like staff or the bot. */
const RESERVED_WORDS = new Set([
  'admin',
  'admins',
  'administrator',
  'mod',
  'mods',
  'moderator',
  'staff',
  'trustee',
  'trustees',
  'volunteer',
  'chair',
  'chairperson',
  'secretary',
  'treasurer',
  'founder',
  'sdk',
  'guardian',
  'bot',
  'discord',
  'official',
]);

/** Letters (any language), spaces, hyphens and apostrophes. Must start with a letter. */
const VALID_PART = /^\p{L}[\p{L}\p{M}' -]*$/u;

export type NameResult = { ok: true; nickname: string } | { ok: false; error: string };

function clean(part: string): string {
  return part
    .normalize('NFC')
    .replace(/[‘’ʼ]/g, "'") // curly apostrophes → straight
    .replace(/\s+/g, ' ')
    .trim();
}

/** Fix ALL CAPS or all lower case. Mixed case (e.g. McDonald) is left alone. */
function fixCapitals(part: string): string {
  const isAllLower = part === part.toLowerCase();
  const isAllUpper = part === part.toUpperCase();
  if (!isAllLower && !isAllUpper) return part;
  return part
    .toLowerCase()
    .replace(
      /(^|[ '-])(\p{L})/gu,
      (_match, sep: string, letter: string) => sep + letter.toUpperCase(),
    );
}

function checkPart(part: string, label: string): string | null {
  if (part.length === 0) return `Please enter your ${label}.`;
  if (part.length > MAX_PART_LENGTH)
    return `Your ${label} must be ${MAX_PART_LENGTH} characters or fewer.`;
  if (!VALID_PART.test(part)) {
    return `Your ${label} can only contain letters, spaces, hyphens (-) and apostrophes (').`;
  }
  if (/['-]{2,}|[ ]['-]|['-][ ]/.test(part) || /['-]$/.test(part)) {
    return `Please check the punctuation in your ${label}.`;
  }
  return null;
}

export function buildNickname(firstName: string, surname: string): NameResult {
  const first = fixCapitals(clean(firstName));
  const last = fixCapitals(clean(surname));

  const problem = checkPart(first, 'first name') ?? checkPart(last, 'surname');
  if (problem !== null) return { ok: false, error: problem };

  const nickname = `${first} ${last}`;
  if (nickname.length > MAX_NICKNAME_LENGTH) {
    return {
      ok: false,
      error: `Your full name is ${nickname.length} characters, but Discord allows ${MAX_NICKNAME_LENGTH}. Please shorten it (for example, use one first name).`,
    };
  }

  const words = nickname.toLowerCase().split(/[ '-]+/);
  if (words.some((word) => RESERVED_WORDS.has(word))) {
    return {
      ok: false,
      error: 'Names cannot include staff or bot words such as "Admin", "Trustee" or "SDK".',
    };
  }

  return { ok: true, nickname };
}
