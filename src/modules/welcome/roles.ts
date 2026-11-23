/**
 * Opt-in notification roles offered in #choose-your-roles.
 */
import type { GuildConfig } from '../../config/guild.js';
import { PermissionLevel } from '../../core/permissions/levels.js';

export type SelfAssignKey = keyof GuildConfig['roles']['selfAssign'];

export interface SelfAssignRole {
  key: SelfAssignKey;
  label: string;
  emoji: string;
  description: string;
  /** Who may pick this role. */
  minLevel: PermissionLevel;
}

export const SELF_ASSIGN_ROLES: readonly SelfAssignRole[] = [
  {
    key: 'clubNews',
    label: 'Club News',
    emoji: '📢',
    description: 'General SDK news in #sdk-announcement',
    minLevel: PermissionLevel.Guest,
  },
  {
    key: 'socialEvents',
    label: 'Social Events',
    emoji: '🎉',
    description: 'Social meet-ups in #sdk-announcement',
    minLevel: PermissionLevel.Guest,
  },
  {
    key: 'practiceAlerts',
    label: 'Practice Alerts',
    emoji: '⏱️',
    description: 'Practice sessions in #member-announcements (members only)',
    minLevel: PermissionLevel.Member,
  },
  {
    key: 'eventAlerts',
    label: 'Event Alerts',
    emoji: '🏁',
    description: 'Events and registration in #member-announcements (members only)',
    minLevel: PermissionLevel.Member,
  },
];

export function findSelfAssignRole(key: string): SelfAssignRole | undefined {
  return SELF_ASSIGN_ROLES.find((role) => role.key === key);
}
