import { AuditLogEvent, EmbedBuilder, Events } from 'discord.js';
import { COLOURS } from '../config/constants.js';
import { isFeatureEnabled } from '../config/features.js';
import { defineEvent } from '../core/types/Event.js';
import { excludedChannelIds, shouldLogChannel } from '../modules/logging/messageLog.js';
import { postAuditLog, styleLogEmbed } from '../modules/logging/postLog.js';

/** Many messages deleted at once (e.g. /purge) → ONE summary entry. */
export default defineEvent({
  name: Events.MessageBulkDelete,
  async execute(ctx, messages, channel) {
    if (!isFeatureEnabled('messageLog')) return;
    if (channel.guildId !== ctx.guild.guildId) return;
    const parentId = channel.isThread() ? channel.parentId : null;
    if (!shouldLogChannel(excludedChannelIds(ctx.guild), channel.id, parentId)) return;

    let deletedBy = 'Unknown';
    try {
      const logs = await channel.guild.fetchAuditLogs({
        type: AuditLogEvent.MessageBulkDelete,
        limit: 3,
      });
      const entry = [...logs.entries.values()].find(
        (e) => e.targetId === channel.id && Date.now() - e.createdTimestamp <= 15_000,
      );
      if (entry?.executorId != null) deletedBy = `<@${entry.executorId}>`;
    } catch (error) {
      ctx.logger.warn({ err: error }, 'Could not read audit log (View Audit Log permission?)');
    }

    const authors = new Set(
      [...messages.values()]
        .map((m) => m.author?.id)
        .filter((id): id is string => id !== undefined),
    );

    await postAuditLog(
      ctx,
      styleLogEmbed(
        ctx,
        new EmbedBuilder()
          .setColor(COLOURS.error)
          .setTitle(`🧹 ${messages.size} messages deleted`)
          .setDescription(
            `in <#${channel.id}>\n\nDeleted by ${deletedBy} · ${authors.size} author${authors.size === 1 ? '' : 's'}`,
          ),
        null,
      ),
    );
  },
});
