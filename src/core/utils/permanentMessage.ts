/**
 * Keep one permanent message in a channel, without reposting on restart.
 *
 *   - Not posted yet          → post it and remember its ID
 *   - Posted, content same    → do nothing
 *   - Posted, content changed → edit the same message
 *   - Deleted by someone      → post it again once
 */
import { createHash } from 'node:crypto';
import type { Client, MessageCreateOptions } from 'discord.js';
import { PanelMessage } from '../database/models/PanelMessage.js';
import type { Logger } from '../logging/logger.js';
import { getSendableChannel } from './channels.js';

export type PermanentResult = 'posted' | 'edited' | 'unchanged' | 'skipped';

/** Fingerprint of the visible content (files are not included). */
export function contentHash(message: MessageCreateOptions): string {
  const json = JSON.stringify({
    content: message.content ?? null,
    embeds: (message.embeds ?? []).map((e) => ('toJSON' in e ? e.toJSON() : e)),
    components: (message.components ?? []).map((c) => ('toJSON' in c ? c.toJSON() : c)),
  });
  return createHash('sha256').update(json).digest('hex');
}

export async function ensurePermanentMessage(
  client: Client,
  logger: Logger,
  key: string,
  channelId: string,
  message: MessageCreateOptions,
): Promise<PermanentResult> {
  const channel = await getSendableChannel(client, channelId, logger, key);
  if (channel === null) return 'skipped';

  const hash = contentHash(message);
  const saved = await PanelMessage.findOne({ key }).lean();

  if (saved !== null && saved.channelId === channel.id) {
    const existing = await channel.messages.fetch(saved.messageId).catch(() => null);
    if (existing !== null) {
      if (saved.contentHash === hash) return 'unchanged';
      await existing.edit({
        content: message.content ?? null,
        embeds: message.embeds ?? [],
        components: message.components ?? [],
        files: message.files ?? [],
        attachments: [],
      });
      await PanelMessage.updateOne({ key }, { $set: { contentHash: hash } });
      logger.info({ key, messageId: existing.id }, 'Permanent message updated');
      return 'edited';
    }
  }

  const posted = await channel.send(message);
  await PanelMessage.updateOne(
    { key },
    { $set: { channelId: channel.id, messageId: posted.id, contentHash: hash } },
    { upsert: true },
  );
  logger.info({ key, messageId: posted.id }, 'Permanent message posted');
  return 'posted';
}
