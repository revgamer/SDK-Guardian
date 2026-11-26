/**
 * Message log helpers: which channels are logged, text formatting, and
 * working out who deleted a message. Pure functions where possible (tested).
 */
import type { GuildConfig } from '../../config/guild.js';

export const NOT_AVAILABLE = '*Text not available (sent before the bot started)*';

/** Channels whose messages are never logged: private board/admin areas and the log channels. */
export function excludedChannelIds(config: GuildConfig): Set<string> {
  const { boardOfTrustees, sdkAdmins, supportAndModeration } = config.channels;
  const ids = [
    ...Object.values(boardOfTrustees),
    ...Object.values(sdkAdmins),
    supportAndModeration.moderatorLogs,
    supportAndModeration.sdkRulesLog,
    supportAndModeration.discordCommunityUpdatesLog,
  ];
  return new Set(ids.filter((id) => id !== ''));
}

/** True if a message in this channel (or a thread inside it) should be logged. */
export function shouldLogChannel(
  excluded: ReadonlySet<string>,
  channelId: string,
  parentId: string | null,
): boolean {
  return !excluded.has(channelId) && (parentId === null || !excluded.has(parentId));
}

/** Maximum characters of message text shown in a log entry. */
export const MAX_LOG_TEXT = 1500;

/**
 * Show message text as a Discord quote ("> " on each line).
 * `strike` crosses it out (used for the old text of an edit).
 */
export function quoteText(text: string | null | undefined, strike = false): string {
  if (text === null || text === undefined) return NOT_AVAILABLE;
  if (text.trim() === '') return '*(no text)*';
  const short = text.length > MAX_LOG_TEXT ? `${text.slice(0, MAX_LOG_TEXT)}…` : text;
  return short
    .split('\n')
    .map((line) => {
      if (line.trim() === '') return '>';
      return strike ? `> ~~${line}~~` : `> ${line}`;
    })
    .join('\n');
}

/** Fit text into an embed field (max 1024 characters). */
export function fieldText(text: string | null | undefined): string {
  if (text === null || text === undefined) return NOT_AVAILABLE;
  if (text.trim() === '') return '*(no text)*';
  return text.length > 1000 ? `${text.slice(0, 1000)}…` : text;
}

export interface DeleteAuditEntry {
  executorId: string | null;
  targetId: string | null;
  channelId: string | null;
  createdTimestamp: number;
}

export type Deleter =
  { kind: 'moderator'; id: string } | { kind: 'author'; id: string } | { kind: 'unknown' };

/**
 * Discord only records a deletion in the audit log when someone ELSE deletes
 * the message. So: a recent matching entry → that person; no entry → the
 * author probably deleted it themselves (shown by name); author unknown → "Unknown".
 */
export function pickDeleter(
  entries: readonly DeleteAuditEntry[],
  authorId: string | null,
  channelId: string,
  now: number,
  windowMs = 10_000,
): Deleter {
  if (authorId === null) return { kind: 'unknown' };
  const match = entries.find(
    (entry) =>
      entry.targetId === authorId &&
      entry.channelId === channelId &&
      now - entry.createdTimestamp <= windowMs &&
      entry.executorId !== null,
  );
  if (match?.executorId != null) return { kind: 'moderator', id: match.executorId };
  return { kind: 'author', id: authorId };
}

export function describeDeleter(deleter: Deleter): string {
  switch (deleter.kind) {
    case 'moderator':
    case 'author':
      return `<@${deleter.id}>`;
    case 'unknown':
      return 'Unknown';
  }
}
