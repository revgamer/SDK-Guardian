import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../../core/embeds/embedFactory.js';
import { AppError } from '../../../core/errors/AppError.js';
import { PermissionLevel } from '../../../core/permissions/levels.js';
import { defineCommand } from '../../../core/types/Command.js';
import { getSendableChannel } from '../../../core/utils/channels.js';
import { buildRolesPanel, buildRulesPanel, buildWelcomeMessage } from '../messages.js';
import { getCurrentRulesVersion } from '../services/onboardingService.js';

export default defineCommand({
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Post the bot panels (Admins only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub.setName('rules-panel').setDescription('Post the Set name / I agree panel in #sdk-rules.'),
    )
    .addSubcommand((sub) =>
      sub
        .setName('roles-panel')
        .setDescription('Post the notification roles panel in #choose-your-roles.'),
    )
    .addSubcommand((sub) =>
      sub
        .setName('welcome-test')
        .setDescription('Post a test welcome message for yourself in #welcome.'),
    ),
  permission: PermissionLevel.Admin,
  cooldownSeconds: 10,
  async execute(interaction, ctx) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const sub = interaction.options.getSubcommand();
    const channels = ctx.guild.channels.welcomeAndStartHere;

    const targets = {
      'rules-panel': {
        id: channels.sdkRules,
        build: async () => buildRulesPanel(await getCurrentRulesVersion()),
      },
      'roles-panel': {
        id: channels.chooseYourRoles,
        build: () => Promise.resolve(buildRolesPanel()),
      },
      'welcome-test': {
        id: channels.welcome,
        build: () => Promise.resolve(buildWelcomeMessage(interaction.member, ctx.guild)),
      },
    } as const;

    const target = targets[sub as keyof typeof targets] as
      (typeof targets)[keyof typeof targets] | undefined;
    if (target === undefined) throw new AppError('Unknown option.');

    const channel = await getSendableChannel(ctx.client, target.id, ctx.logger, sub);
    if (channel === null) {
      throw new AppError(
        'I cannot post in that channel. Check its ID with /config check and my permissions.',
      );
    }
    const message = await channel.send(await target.build());
    ctx.logger.info({ sub, channelId: channel.id, by: interaction.user.id }, 'Panel posted');

    await interaction.editReply({
      embeds: [createEmbed('success', { title: 'Posted', description: `Done: ${message.url}` })],
    });
  },
});
