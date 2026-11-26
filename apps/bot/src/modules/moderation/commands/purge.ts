import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type Message,
} from 'discord.js';
import { settings } from '../../../config/settings.js';
import { createEmbed } from '../../../core/embeds/embedFactory.js';
import { AppError } from '../../../core/errors/AppError.js';
import { PermissionLevel } from '../../../core/permissions/levels.js';
import { defineCommand } from '../../../core/types/Command.js';
import { customId, LOCAL_PREFIX } from '../../../core/types/Component.js';
import { postModLog } from '../notify.js';
import { reasonOption } from '../options.js';
import { createCase } from '../services/caseService.js';

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export default defineCommand({
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Delete recent messages in this channel (Volunteers and above).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((opt) =>
      opt
        .setName('amount')
        .setDescription('How many messages (1–100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100),
    )
    .addStringOption(reasonOption)
    .addUserOption((opt) =>
      opt.setName('user').setDescription('Only delete messages from this person'),
    ),
  permission: PermissionLevel.Volunteer,
  cooldownSeconds: 10,
  async execute(interaction, ctx) {
    const amount = interaction.options.getInteger('amount', true);
    const reason = interaction.options.getString('reason', true);
    const user = interaction.options.getUser('user');
    const channel = interaction.channel;
    if (channel === null || !('bulkDelete' in channel)) {
      throw new AppError('Messages cannot be purged in this type of channel.');
    }

    // Large purges need confirmation.
    if (amount > settings.moderation.purgeConfirmThreshold) {
      const confirmId = customId(LOCAL_PREFIX, 'purge', interaction.id, 'yes');
      const cancelId = customId(LOCAL_PREFIX, 'purge', interaction.id, 'no');
      const reply = await interaction.reply({
        embeds: [
          createEmbed('warning', {
            title: `Delete ${amount} messages?`,
            description: user
              ? `Only messages from ${user.toString()}.`
              : 'Messages from everyone in this channel.',
          }),
        ],
        components: [
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId(confirmId)
              .setLabel('Yes, delete')
              .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
              .setCustomId(cancelId)
              .setLabel('Cancel')
              .setStyle(ButtonStyle.Secondary),
          ),
        ],
        flags: MessageFlags.Ephemeral,
        withResponse: true,
      });

      const message = reply.resource?.message;
      if (!message) throw new AppError('Could not show the confirmation.');
      const press = await message
        .awaitMessageComponent({
          componentType: ComponentType.Button,
          filter: (i) => i.user.id === interaction.user.id,
          time: 30_000,
        })
        .catch(() => null);

      if (press?.customId !== confirmId) {
        await interaction.editReply({
          embeds: [
            createEmbed('info', { title: 'Cancelled', description: 'No messages were deleted.' }),
          ],
          components: [],
        });
        if (press) await press.deferUpdate();
        return;
      }
      await press.deferUpdate();
    } else {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    }

    const fetched = await channel.messages.fetch({ limit: 100 });
    const cutoff = Date.now() - FOURTEEN_DAYS_MS;
    const toDelete: Message[] = [...fetched.values()]
      .filter(
        (m) =>
          (user === null || m.author.id === user.id) && m.createdTimestamp > cutoff && !m.pinned,
      )
      .slice(0, amount);

    const deleted = toDelete.length === 0 ? 0 : (await channel.bulkDelete(toDelete, true)).size;

    const doc = await createCase({
      type: 'purge',
      targetId: user?.id ?? null,
      moderatorId: interaction.user.id,
      reason,
      messageCount: deleted,
      channelId: channel.id,
    });
    await postModLog(ctx, doc);
    await interaction.editReply({
      embeds: [
        createEmbed('success', {
          title: `Case #${doc.caseNumber} — ${deleted} message(s) deleted`,
          description:
            'Pinned messages and messages older than 14 days are not deleted (Discord limit).',
        }),
      ],
      components: [],
    });
  },
});
