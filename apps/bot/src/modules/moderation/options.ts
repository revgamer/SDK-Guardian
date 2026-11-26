import type { SlashCommandStringOption } from 'discord.js';

/** The required "reason" option used by every moderation command. */
export const reasonOption = (option: SlashCommandStringOption): SlashCommandStringOption =>
  option
    .setName('reason')
    .setDescription('Why? This is saved and shown in the log.')
    .setRequired(true)
    .setMinLength(3)
    .setMaxLength(500);
