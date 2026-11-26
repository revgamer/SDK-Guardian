import { PermissionLevel } from '../../../core/permissions/levels.js';
import { defineComponent } from '../../../core/types/Component.js';
import { buildNameModal, IDS } from '../messages.js';

/** "Set your name" button → opens the form. */
export default defineComponent({
  prefix: IDS.setNameButton,
  permission: PermissionLevel.Everyone,
  async execute(interaction) {
    if (!interaction.isButton()) return;
    await interaction.showModal(buildNameModal());
  },
});
