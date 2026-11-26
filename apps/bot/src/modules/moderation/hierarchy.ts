/**
 * Role hierarchy rules. Pure function — easy to test.
 */
export interface ActorInfo {
  id: string;
  isOwner: boolean;
  highestRolePosition: number;
}

export interface TargetInfo {
  id: string;
  isOwner: boolean;
  isBot: boolean;
  highestRolePosition: number;
}

/** Returns a reason the action is not allowed, or null if it is allowed. */
export function hierarchyProblem(
  actor: ActorInfo,
  target: TargetInfo,
  botHighestRolePosition: number,
): string | null {
  if (target.id === actor.id) return 'You cannot use this on yourself.';
  if (target.isOwner) return 'The server owner cannot be moderated.';
  if (target.isBot) return 'Bots cannot be moderated with this command.';
  if (!actor.isOwner && target.highestRolePosition >= actor.highestRolePosition) {
    return 'This person has an equal or higher role than you.';
  }
  if (target.highestRolePosition >= botHighestRolePosition) {
    return "My role is not high enough. Ask an Admin to move SDK Guardian's role higher.";
  }
  return null;
}
