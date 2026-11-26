import type { Client, SendableChannels } from 'discord.js';
import type { Logger } from '../logging/logger.js';

/**
 * Fetch a channel the bot can post in. Returns null (and logs why) if the ID
 * is empty, the channel is gone, or it is not a text channel.
 */
export async function getSendableChannel(
  client: Client,
  channelId: string,
  logger: Logger,
  purpose: string,
): Promise<SendableChannels | null> {
  if (channelId === '') {
    logger.warn({ purpose }, 'Channel not set in guild.json');
    return null;
  }
  try {
    const channel = await client.channels.fetch(channelId);
    if (channel?.isSendable() === true) return channel;
    logger.warn({ purpose, channelId }, 'Channel is not a text channel the bot can post in');
  } catch (error) {
    logger.warn({ err: error, purpose, channelId }, 'Could not fetch channel');
  }
  return null;
}

/** A clickable link to a channel, for link buttons. */
export function channelUrl(guildId: string, channelId: string): string {
  return `https://discord.com/channels/${guildId}/${channelId}`;
}
