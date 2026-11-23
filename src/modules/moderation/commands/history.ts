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
import { caseTitle } from '../notify.js';
import { countActiveWarnings, listCases } from '../services/caseService.js';

export default defineCommand({
  data: new SlashCommandBuilder()
    .setName('history')
    .setDescription("A member's moderation history (Volunteers and above).")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((opt) => opt.setName('user').setDescription('Member').setRequired(true)),
  permission: PermissionLevel.Volunteer,
  cooldownSeconds: 3,
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const user = interaction.options.getUser('user', true);
    const [cases, active] = await Promise.all([
      listCases(user.id, 25),
      countActiveWarnings(user.id),
    ]);
    const lines = cases.map(
      (c) =>
        `${caseTitle(c)} · ${time(c.createdAt, TimestampStyles.ShortDate)}\n  ${c.reason.slice(0, 90)}`,
    );
    await interaction.editReply({
      embeds: [
        createEmbed('info', {
          title: `History for ${user.username}`,
          description:
            `Active warnings: **${active}**\n\n` +
            (lines.length === 0 ? 'No cases on record.' : lines.join('\n').slice(0, 3800)) +
            '\n\nUse **/case number** for full details.',
        }),
      ],
    });
  },
});
