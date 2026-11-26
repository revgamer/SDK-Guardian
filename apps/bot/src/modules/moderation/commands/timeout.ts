import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { settings } from '../../../config/settings.js';
import { createEmbed } from '../../../core/embeds/embedFactory.js';
import { AppError, ValidationError } from '../../../core/errors/AppError.js';
import { toMemberIdentity } from '../../../core/permissions/guard.js';
import { getPermissionLevel, PermissionLevel } from '../../../core/permissions/levels.js';
import { defineCommand } from '../../../core/types/Command.js';
import { formatDuration, parseDuration } from '../../../core/utils/duration.js';
import { notifyMember, postModLog } from '../notify.js';
import { reasonOption } from '../options.js';
import { createCase } from '../services/caseService.js';
import { assertCanModerate, auditReason, requireMember } from '../targets.js';

export default defineCommand({
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeouts / mute (Volunteers and above).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Stop a member from posting for a time.')
        .addUserOption((opt) => opt.setName('user').setDescription('Member').setRequired(true))
        .addStringOption((opt) =>
          opt
            .setName('duration')
            .setDescription('e.g. 10m, 2h, 1d, 1w')
            .setRequired(true)
            .setMaxLength(20),
        )
        .addStringOption(reasonOption),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('End a timeout early.')
        .addUserOption((opt) => opt.setName('user').setDescription('Member').setRequired(true))
        .addStringOption(reasonOption),
    ),
  permission: PermissionLevel.Volunteer,
  cooldownSeconds: 3,
  async execute(interaction, ctx) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = requireMember(interaction);
    assertCanModerate(interaction, target);
    const reason = interaction.options.getString('reason', true);

    if (!target.moderatable) {
      throw new AppError(
        "I can't time out this member. Check my role position and the Moderate Members permission.",
      );
    }

    if (interaction.options.getSubcommand() === 'remove') {
      if (!target.isCommunicationDisabled())
        throw new ValidationError('This member is not timed out.');
      await target.timeout(null, auditReason(interaction.user.tag, reason));
      const doc = await createCase({
        type: 'untimeout',
        targetId: target.id,
        moderatorId: interaction.user.id,
        reason,
      });
      await postModLog(ctx, doc);
      await interaction.editReply({
        embeds: [
          createEmbed('success', {
            title: `Case #${doc.caseNumber} — timeout removed`,
            description: `${target.toString()} can post again.`,
          }),
        ],
      });
      return;
    }

    const minutes = parseDuration(interaction.options.getString('duration', true));
    if (minutes === null)
      throw new ValidationError('Please write the duration like 10m, 2h, 1d or 1w.');

    const level = getPermissionLevel(toMemberIdentity(interaction.member), ctx.guild.roles);
    const limit =
      level >= PermissionLevel.Trustee
        ? settings.moderation.maxTimeoutMinutes
        : settings.moderation.volunteerMaxTimeoutMinutes;
    if (minutes > limit)
      throw new ValidationError(`The longest timeout you can give is ${formatDuration(limit)}.`);

    await target.timeout(minutes * 60_000, auditReason(interaction.user.tag, reason));
    const delivered = await notifyMember(ctx, target.user, {
      action: 'Timeout',
      reason,
      duration: formatDuration(minutes),
    });
    const doc = await createCase({
      type: 'timeout',
      targetId: target.id,
      moderatorId: interaction.user.id,
      reason,
      durationMinutes: minutes,
      dmDelivered: delivered,
    });
    await postModLog(ctx, doc);
    await interaction.editReply({
      embeds: [
        createEmbed('success', {
          title: `Case #${doc.caseNumber} — timeout given`,
          description: `${target.toString()} is timed out for ${formatDuration(minutes)}.`,
        }),
      ],
    });
  },
});
