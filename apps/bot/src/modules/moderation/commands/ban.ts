import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../../core/embeds/embedFactory.js';
import { AppError, NotFoundError, ValidationError } from '../../../core/errors/AppError.js';
import { PermissionLevel } from '../../../core/permissions/levels.js';
import { defineCommand } from '../../../core/types/Command.js';
import { notifyMember, postModLog } from '../notify.js';
import { reasonOption } from '../options.js';
import { createCase } from '../services/caseService.js';
import { assertCanModerate, auditReason } from '../targets.js';

const DELETE_CHOICES = [
  { name: "Don't delete messages", value: 0 },
  { name: 'Last hour', value: 3600 },
  { name: 'Last 24 hours', value: 86_400 },
  { name: 'Last 7 days', value: 604_800 },
];

export default defineCommand({
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban and unban (Trustees and above).')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Ban someone from the server.')
        .addUserOption((opt) =>
          opt.setName('user').setDescription('Person to ban').setRequired(true),
        )
        .addStringOption(reasonOption)
        .addIntegerOption((opt) =>
          opt
            .setName('delete-messages')
            .setDescription('Also delete their recent messages')
            .addChoices(...DELETE_CHOICES),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Unban someone.')
        .addStringOption((opt) =>
          opt
            .setName('user-id')
            .setDescription('Discord ID of the banned person')
            .setRequired(true)
            .setMinLength(17)
            .setMaxLength(20),
        )
        .addStringOption(reasonOption),
    ),
  permission: PermissionLevel.Trustee,
  cooldownSeconds: 3,
  async execute(interaction, ctx) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const reason = interaction.options.getString('reason', true);
    const guild = interaction.guild;

    if (interaction.options.getSubcommand() === 'remove') {
      const userId = interaction.options.getString('user-id', true).trim();
      if (!/^\d{17,20}$/.test(userId)) throw new ValidationError('That is not a valid Discord ID.');
      const ban = await guild.bans.fetch(userId).catch(() => null);
      if (ban === null) throw new NotFoundError('That person is not banned.');

      await guild.bans.remove(userId, auditReason(interaction.user.tag, reason));
      const doc = await createCase({
        type: 'unban',
        targetId: userId,
        moderatorId: interaction.user.id,
        reason,
      });
      await postModLog(ctx, doc);
      await interaction.editReply({
        embeds: [
          createEmbed('success', {
            title: `Case #${doc.caseNumber} — unbanned`,
            description: `${ban.user.username} can rejoin.`,
          }),
        ],
      });
      return;
    }

    const user = interaction.options.getUser('user', true);
    const member = interaction.options.getMember('user');
    let delivered: boolean | null = null;

    if (member !== null) {
      assertCanModerate(interaction, member);
      if (!member.bannable)
        throw new AppError(
          "I can't ban this member. Check my role position and the Ban Members permission.",
        );
      // Tell them first — after the ban the bot can no longer DM them.
      delivered = await notifyMember(ctx, user, { action: 'Banned from the server', reason });
    } else if (user.id === interaction.user.id) {
      throw new ValidationError('You cannot use this on yourself.');
    }

    await guild.bans.create(user.id, {
      reason: auditReason(interaction.user.tag, reason),
      deleteMessageSeconds: interaction.options.getInteger('delete-messages') ?? 0,
    });

    const doc = await createCase({
      type: 'ban',
      targetId: user.id,
      moderatorId: interaction.user.id,
      reason,
      dmDelivered: delivered,
    });
    await postModLog(ctx, doc);
    await interaction.editReply({
      embeds: [
        createEmbed('success', {
          title: `Case #${doc.caseNumber} — banned`,
          description: `${user.username} was banned.`,
        }),
      ],
    });
  },
});
