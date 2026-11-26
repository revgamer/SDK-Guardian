/**
 * Runs button, select-menu and form (modal) handlers safely.
 */
import { MessageFlags } from 'discord.js';
import type {
  ButtonInteraction,
  ModalSubmitInteraction,
  StringSelectMenuInteraction,
} from 'discord.js';
import { createEmbed } from '../embeds/embedFactory.js';
import { handleInteractionError } from '../errors/errorHandler.js';
import { assertPermission, toMemberIdentity } from '../permissions/guard.js';
import type { BotContext } from '../types/BotContext.js';
import { LOCAL_PREFIX, parseCustomId } from '../types/Component.js';

type AnyComponent = ButtonInteraction | StringSelectMenuInteraction | ModalSubmitInteraction;

export async function routeComponent(interaction: AnyComponent, ctx: BotContext): Promise<void> {
  const { prefix, args } = parseCustomId(interaction.customId);

  // Handled by a collector inside a command (e.g. purge confirmation).
  if (prefix === LOCAL_PREFIX) return;

  if (!interaction.inCachedGuild() || interaction.guildId !== ctx.guild.guildId) return;

  const handler = ctx.components.get(prefix);
  if (handler === undefined) {
    ctx.logger.warn({ customId: interaction.customId }, 'No handler for component');
    await interaction.reply({
      embeds: [
        createEmbed('error', {
          title: 'Button not available',
          description: 'This button is no longer active. Please ask an Admin to repost it.',
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const logFields = { component: prefix, userId: interaction.user.id };
  try {
    assertPermission(toMemberIdentity(interaction.member), handler.permission, ctx.guild.roles);
    await handler.execute(interaction, args, ctx);
    ctx.logger.info(logFields, 'Component handled');
  } catch (error) {
    await handleInteractionError(interaction, error, ctx.logger.child(logFields));
  }
}
