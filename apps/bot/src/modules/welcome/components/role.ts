import { MessageFlags } from 'discord.js';
import { createEmbed } from '../../../core/embeds/embedFactory.js';
import { AppError, PermissionError, ValidationError } from '../../../core/errors/AppError.js';
import { toMemberIdentity } from '../../../core/permissions/guard.js';
import { getPermissionLevel, PermissionLevel } from '../../../core/permissions/levels.js';
import { defineComponent } from '../../../core/types/Component.js';
import { IDS } from '../messages.js';
import { findSelfAssignRole } from '../roles.js';

/** Notification role buttons in #choose-your-roles: press to turn on/off. */
export default defineComponent({
  prefix: IDS.roleButton,
  permission: PermissionLevel.Guest,
  async execute(interaction, args, ctx) {
    if (!interaction.isButton()) return;
    const choice = findSelfAssignRole(args[0] ?? '');
    if (choice === undefined) throw new ValidationError('This button is out of date.');

    const roleId = ctx.guild.roles.selfAssign[choice.key];
    if (roleId === '') throw new AppError('This role has not been set up yet.');

    const member = interaction.member;
    if (getPermissionLevel(toMemberIdentity(member), ctx.guild.roles) < choice.minLevel) {
      throw new PermissionError(`**${choice.label}** is for SDK Members only.`);
    }

    const hasRole = member.roles.cache.has(roleId);
    try {
      if (hasRole) await member.roles.remove(roleId, 'Notification role turned off');
      else await member.roles.add(roleId, 'Notification role turned on');
    } catch (error) {
      ctx.logger.error({ err: error, roleId }, 'Could not change notification role');
      throw new AppError('I could not change this role. Please tell an Admin.');
    }

    await interaction.reply({
      embeds: [
        createEmbed('success', {
          title: `${choice.emoji} ${choice.label} ${hasRole ? 'off' : 'on'}`,
          description: hasRole
            ? `You will no longer get **${choice.label}** notifications.`
            : `You will now get **${choice.label}** notifications.`,
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  },
});
