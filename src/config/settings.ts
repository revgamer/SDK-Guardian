/**
 * Club settings that the Board may want to change.
 *
 * Changing a value here only needs a bot restart — no code changes.
 * (A later phase can move these into the database so the dashboard can edit them.)
 */
export interface Settings {
  readonly moderation: {
    readonly volunteerMaxTimeoutMinutes: number;
    readonly maxTimeoutMinutes: number;
    readonly warningActiveDays: number;
    readonly caseRetentionDays: number;
    readonly purgeConfirmThreshold: number;
  };
  readonly welcome: {
    readonly postWelcomeMessage: boolean;
    readonly nameChangeCooldownMinutes: number;
  };
}

export const settings: Settings = {
  moderation: {
    /** Longest timeout a Volunteer can give (minutes). Default: 7 days. */
    volunteerMaxTimeoutMinutes: 7 * 24 * 60,
    /** Longest timeout Trustees and Admins can give. Discord's limit is 28 days. */
    maxTimeoutMinutes: 28 * 24 * 60,
    /** Warnings stop counting as "active" after this many days (the record is kept). */
    warningActiveDays: 90,
    /** Case records are deleted automatically after this many days. To be confirmed by the Board. */
    caseRetentionDays: 365,
    /** Purges larger than this need a confirm button. */
    purgeConfirmThreshold: 20,
  },
  welcome: {
    /** Post a welcome message in #welcome when someone joins. */
    postWelcomeMessage: true,
    /** Minutes a person must wait between name changes (after a successful change). */
    nameChangeCooldownMinutes: 10,
  },
};
