import {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  time,
  TimestampStyles,
} from 'discord.js';
import { createEmbed } from '../../../core/embeds/embedFactory.js';
import { PermissionLevel } from '../../../core/permissions/levels.js';
import { defineCommand } from '../../../core/types/Command.js';
import { notifyMember, postModLog } from '../notify.js';
import { reasonOption } from '../options.js';
import {
  countActiveWarnings,
  createCase,
  isActiveWarning,
  listCases,
  revokeWarning,
  setDmDelivered,
} from '../services/caseService.js';
import { assertCanModerate, requireMember } from '../targets.js';
import { settings } from '../../../config/settings.js';

export default defineCommand({
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warnings (Volunteers and above).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Give a member a warning.')
        .addUserOption((opt) =>
          opt.setName('user').setDescription('Member to warn').setRequired(true),
        )
        .addStringOption(reasonOption),
    )
    .addSubcommand((sub) =>
      sub
        .setName('list')
        .setDescription("Show a member's warnings.")
        .addUserOption((opt) => opt.setName('user').setDescription('Member').setRequired(true)),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Cancel a warning.')
        .addIntegerOption((opt) =>
          opt.setName('case').setDescription('Case number').setRequired(true).setMinValue(1),
        )
        .addStringOption(reasonOption),
    ),
  permission: PermissionLevel.Volunteer,
  cooldownSeconds: 3,
  async execute(interaction, ctx) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const sub = interaction.options.getSubcommand();

    if (sub === 'add') {
      const target = requireMember(interaction);
      assertCanModerate(interaction, target);
      const reason = interaction.options.getString('reason', true);

      const doc = await createCase({
        type: 'warn',
        targetId: target.id,
        moderatorId: interaction.user.id,
        reason,
      });
      const delivered = await notifyMember(ctx, target.user, { action: 'Warning', reason });
      await setDmDelivered(doc.caseNumber, delivered);
      const active = await countActiveWarnings(target.id);

      await postModLog(ctx, { ...doc, dmDelivered: delivered }, [
        { name: 'Active warnings', value: String(active) },
      ]);
      await interaction.editReply({
        embeds: [
          createEmbed('success', {
            title: `Case #${doc.caseNumber} — warning given`,
            description:
              `${target.toString()} now has **${active}** active warning(s).` +
              (delivered ? '' : '\n⚠️ They could not be told by DM (DMs closed).'),
          }),
        ],
      });
      return;
    }

    if (sub === 'list') {
      const user = interaction.options.getUser('user', true);
      const warnings = (await listCases(user.id, 50)).filter((c) => c.type === 'warn');
      const lines = warnings.map((c) => {
        const state =
          c.status === 'revoked' ? '~~cancelled~~' : isActiveWarning(c) ? '**active**' : 'expired';
        return `#${c.caseNumber} · ${time(c.createdAt, TimestampStyles.ShortDate)} · ${state} · ${c.reason.slice(0, 80)}`;
      });
      await interaction.editReply({
        embeds: [
          createEmbed('info', {
            title: `Warnings for ${user.username}`,
            description:
              lines.length === 0
                ? 'No warnings on record.'
                : `${lines.join('\n').slice(0, 3900)}\n\nWarnings stop counting after ${settings.moderation.warningActiveDays} days.`,
          }),
        ],
      });
      return;
    }

    // remove
    const caseNumber = interaction.options.getInteger('case', true);
    const reason = interaction.options.getString('reason', true);
    const doc = await revokeWarning(caseNumber, interaction.user.id, reason);
    await postModLog(ctx, doc);
    await interaction.editReply({
      embeds: [
        createEmbed('success', {
          title: `Case #${caseNumber} cancelled`,
          description: 'The warning no longer counts.',
        }),
      ],
    });
  },
});
