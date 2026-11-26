import { SlashCommandBuilder } from 'discord.js';
import { PermissionLevel } from '../../../core/permissions/levels.js';
import { defineCommand } from '../../../core/types/Command.js';
import { buildNameModal } from '../messages.js';

export default defineCommand({
  data: new SlashCommandBuilder()
    .setName('nickname')
    .setDescription('Change your server name (first name and surname).'),
  permission: PermissionLevel.Everyone,
  cooldownSeconds: 5,
  async execute(interaction) {
    await interaction.showModal(buildNameModal());
  },
});
