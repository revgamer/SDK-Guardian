import { describe, expect, it } from 'vitest';
import { hierarchyProblem } from '../../src/modules/moderation/hierarchy.js';

const actor = { id: 'a', isOwner: false, highestRolePosition: 10 };
const target = { id: 't', isOwner: false, isBot: false, highestRolePosition: 5 };
const BOT = 20;

describe('hierarchyProblem', () => {
  it('allows acting on a lower role', () => {
    expect(hierarchyProblem(actor, target, BOT)).toBeNull();
  });

  it('blocks acting on yourself', () => {
    expect(hierarchyProblem(actor, { ...target, id: 'a' }, BOT)).toMatch(/yourself/);
  });

  it('blocks the server owner', () => {
    expect(hierarchyProblem(actor, { ...target, isOwner: true }, BOT)).toMatch(/owner/);
  });

  it('blocks bots', () => {
    expect(hierarchyProblem(actor, { ...target, isBot: true }, BOT)).toMatch(/Bots/);
  });

  it('blocks equal or higher roles', () => {
    expect(hierarchyProblem(actor, { ...target, highestRolePosition: 10 }, BOT)).toMatch(
      /equal or higher/,
    );
    expect(hierarchyProblem(actor, { ...target, highestRolePosition: 11 }, BOT)).toMatch(
      /equal or higher/,
    );
  });

  it('lets the server owner act on anyone below the bot', () => {
    expect(
      hierarchyProblem({ ...actor, isOwner: true, highestRolePosition: 0 }, target, BOT),
    ).toBeNull();
  });

  it('blocks targets at or above the bot', () => {
    expect(
      hierarchyProblem(
        { ...actor, highestRolePosition: 30 },
        { ...target, highestRolePosition: 20 },
        BOT,
      ),
    ).toMatch(/My role/);
  });
});
