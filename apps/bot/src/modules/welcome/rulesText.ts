/**
 * SDK community rules — the text shown in #sdk-rules.
 *
 * Edit the wording here, then restart the bot: it edits the existing rules
 * message (it never reposts). Editing the text does NOT ask everyone to agree
 * again — use /rules new-version for that.
 *
 * Limits (Discord): up to 25 rules, title up to 256 characters,
 * text up to 1024 characters each, about 5,000 characters in total.
 *
 * Use {channel:key} to link a channel from guild.json, e.g. {channel:questionAndAdvice}.
 */

export const RULES_TITLE = '📜 Scotland Deaf Karting — Community Rules';

export const RULES_INTRO =
  'Welcome to SDK, a Deaf-led karting club. Please read every rule. ' +
  'By pressing **I have read and agree** you accept them.';

export const RULES: readonly { title: string; text: string }[] = [
  {
    title: '1 · Respect everyone',
    text: 'Be kind and inclusive. No harassment, bullying, hate speech or discrimination of any kind.',
  },
  {
    title: '2 · Communication',
    text: 'Written English and BSL are both welcome. Nobody has to use voice. Be patient with different levels of English.',
  },
  {
    title: '3 · Safety and young members',
    text: 'Members aged 14–17 are part of SDK. Adults must not send private messages to junior members about club matters; use club channels.',
  },
  {
    title: '4 · Privacy and consent',
    text: "Ask before posting photos, videos or BSL recordings of other people. Never share anyone's personal details.",
  },
  {
    title: '5 · At the track',
    text: 'Larkhall Circuit staff, marshals and safety briefings always come first. Official timing decisions are final.',
  },
  {
    title: '6 · Keep it clean',
    text: 'No spam, adverts, scams, adult content or illegal content. Partner posts only in {channel:partnersAndSponsors}.',
  },
  {
    title: '7 · Use the right channel',
    text: 'Keep topics in their channels. Questions go in {channel:questionAndAdvice}.',
  },
  {
    title: '8 · Reporting and moderation',
    text: 'Report problems privately in {channel:reportAnIssue}. Volunteers and Trustees may warn, time out or remove members. Every action is recorded and can be appealed. Deleted and edited messages are logged for moderation.',
  },
  {
    title: '9 · Discord rules',
    text: "You must also follow Discord's [Terms of Service](https://discord.com/terms) and [Community Guidelines](https://discord.com/guidelines).",
  },
];
