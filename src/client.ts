/**
 * Creates the Discord client.
 *
 * Intents (what the bot is told about):
 * - Guilds: servers, channels, roles
 * - GuildMembers: members joining (welcome message). PRIVILEGED — must also be
 *   switched on in the Developer Portal → Bot → "Server Members Intent".
 */
import { Client, GatewayIntentBits, Options, Partials } from 'discord.js';

export function createClient(): Client {
  return new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
    // Receive "member left" even for members not in the bot's memory (e.g. after a restart).
    partials: [Partials.GuildMember],
    // Never ping anyone unless a message explicitly allows it.
    allowedMentions: { parse: [], repliedUser: false },
    makeCache: Options.cacheWithLimits({
      ...Options.DefaultMakeCacheSettings,
      MessageManager: 50,
    }),
  });
}
