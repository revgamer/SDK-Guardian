import { Events } from 'discord.js';
import { isFeatureEnabled } from '../config/features.js';
import { defineEvent } from '../core/types/Event.js';
import { ensureRulesMessage } from '../modules/welcome/services/rulesMessage.js';

export default defineEvent({
  name: Events.ClientReady,
  once: true,
  async execute(ctx, client) {
    ctx.logger.info(
      { tag: client.user.tag, commands: ctx.commands.size },
      'SDK Guardian is online',
    );

    // SDK Guardian is for SDK's server only. Leave any other server.
    for (const guild of client.guilds.cache.values()) {
      if (guild.id !== ctx.guild.guildId) {
        ctx.logger.warn(
          { guildId: guild.id, guildName: guild.name },
          'Leaving unauthorised server',
        );
        await guild.leave();
      }
    }

    if (!client.guilds.cache.has(ctx.guild.guildId)) {
      ctx.logger.warn(
        { guildId: ctx.guild.guildId },
        'The bot is not in the configured SDK server. Check guildId and the invite.',
      );
    }

    // Permanent rules message: posted once, edited only when the text changes.
    if (isFeatureEnabled('welcome')) {
      try {
        await ensureRulesMessage(ctx);
      } catch (error) {
        ctx.logger.error({ err: error }, 'Could not post or update the rules message');
      }
    }
  },
});
