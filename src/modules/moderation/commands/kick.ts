import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../../core/embeds/embedFactory.js';
import { AppError } from '../../../core/errors/AppError.js';
import { PermissionLevel } from '../../../core/permissions/levels.js';
import { defineCommand } from '../../../core/types/Command.js';
import { notifyMember, postModLog } from '../notify.js';
import { reasonOption } from '../options.js';
import { createCase } from '../services/caseService.js';
import { assertCanModerate, auditReason, requireMember } from '../targets.js';

export default defineCommand({
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Remove a member from the server. They can rejoin (Trustees and above).')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption((opt) => opt.setName('user').setDescription('Member').setRequired(true))
    .addStringOption(reasonOption),
  permission: PermissionLevel.Trustee,
  cooldownSeconds: 3,
  async execute(interaction, ctx) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = requireMember(interaction);
    assertCanModerate(interaction, target);
    if (!target.kickable)
      throw new AppError(
        "I can't kick this member. Check my role position and the Kick Members permission.",
      );
    const reason = interaction.options.getString('reason', true);

    // Tell them first — after the kick the bot can no longer DM them.
    const delivered = await notifyMember(ctx, target.user, {
      action: 'Removed from the server',
      reason,
    });
    await target.kick(auditReason(interaction.user.tag, reason));

    const doc = await createCase({
      type: 'kick',
      targetId: target.id,
      moderatorId: interaction.user.id,
      reason,
      dmDelivered: delivered,
    });
    await postModLog(ctx, doc);
    await interaction.editReply({
      embeds: [
        createEmbed('success', {
          title: `Case #${doc.caseNumber} — member kicked`,
          description: `${target.user.username} was removed.`,
        }),
      ],
    });
  },
});
