import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { PermissionLevel } from '../../../core/permissions/levels.js';
import { defineCommand } from '../../../core/types/Command.js';
import { buildCaseEmbed } from '../notify.js';
import { getCase } from '../services/caseService.js';

export default defineCommand({
  data: new SlashCommandBuilder()
    .setName('case')
    .setDescription('View a moderation case (Volunteers and above).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addIntegerOption((opt) =>
      opt.setName('number').setDescription('Case number').setRequired(true).setMinValue(1),
    ),
  permission: PermissionLevel.Volunteer,
  cooldownSeconds: 3,
  async execute(interaction) {
    const doc = await getCase(interaction.options.getInteger('number', true));
    await interaction.reply({ embeds: [buildCaseEmbed(doc)], flags: MessageFlags.Ephemeral });
  },
});
