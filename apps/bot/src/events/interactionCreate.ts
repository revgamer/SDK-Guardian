import { Events } from 'discord.js';
import { routeChatCommand } from '../core/interactions/commandRouter.js';
import { routeComponent } from '../core/interactions/componentRouter.js';
import { defineEvent } from '../core/types/Event.js';
import { CooldownManager } from '../core/utils/cooldowns.js';

const cooldowns = new CooldownManager();

/** Receives every interaction: slash commands, buttons, select menus and forms. */
export default defineEvent({
  name: Events.InteractionCreate,
  async execute(ctx, interaction) {
    if (interaction.isChatInputCommand()) {
      await routeChatCommand(interaction, ctx, cooldowns);
    } else if (
      interaction.isButton() ||
      interaction.isStringSelectMenu() ||
      interaction.isModalSubmit()
    ) {
      await routeComponent(interaction, ctx);
    }
  },
});
