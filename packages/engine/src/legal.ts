import { beats, byCost, rankOf, suitOf, type Card } from './cards.ts';
import { at, boutLimit, isIn, isOpen, isRankOnTable, nextAfter } from './table.ts';
import type { Action, GameState, Reason } from './types.ts';

/** Why the player cannot do it now, or null when the move is fine. The only place with the rules of moves. */
export function whyNot(state: GameState, player: number, action: Action): Reason | null {
  if (state.result) return 'GAME_OVER';
  if (!isIn(state, player)) return 'NOT_IN_GAME';
  const hand = at(state.hands, player);
  const isDefender = player === state.defender;

  switch (action.type) {
    case 'attack': {
      const [first] = action.cards;
      if (player !== state.attacker) return 'NOT_YOUR_TURN';
      if (state.table.length > 0) return 'BOUT_STARTED';
      if (!first) return 'NO_CARDS';
      if (new Set(action.cards).size < action.cards.length) return 'SAME_CARD_TWICE';
      if (!action.cards.every((card) => hand.includes(card))) return 'CARD_NOT_IN_HAND';
      if (!action.cards.every((card) => rankOf(card) === rankOf(first))) return 'RANKS_DIFFER';
      return action.cards.length > state.limit ? 'LIMIT_REACHED' : null;
    }
    case 'throw':
      if (isDefender) return 'DEFENDER_CANNOT_THROW';
      if (state.table.length === 0) return 'NOT_YOUR_TURN';
      if (!hand.includes(action.card)) return 'CARD_NOT_IN_HAND';
      if (state.passed[player]) return 'ALREADY_PASSED';
      if (!isRankOnTable(state, action.card)) return 'RANK_NOT_ON_TABLE';
      return state.table.length >= state.limit ? 'LIMIT_REACHED' : null;
    case 'defend': {
      if (!isDefender) return 'NOT_YOUR_TURN';
      if (state.taking) return 'ALREADY_TAKING';
      if (!hand.includes(action.card)) return 'CARD_NOT_IN_HAND';
      const pair = state.table.find(({ attack }) => attack === action.against);
      if (!pair) return 'NO_SUCH_ATTACK';
      if (pair.defense) return 'ALREADY_BEATEN';
      if (beats(action.card, pair.attack, state.trump)) return null;
      if (suitOf(action.card) === suitOf(pair.attack)) return 'TOO_LOW';
      return suitOf(pair.attack) === state.trump ? 'NEEDS_HIGHER_TRUMP' : 'WRONG_SUIT';
    }
    case 'transfer': {
      if (state.config.mode !== 'transfer') return 'NO_TRANSFER_IN_THIS_MODE';
      const [first] = state.table;
      if (!isDefender || !first) return 'NOT_YOUR_TURN';
      if (state.taking) return 'ALREADY_TAKING';
      if (state.table.some((pair) => pair.defense)) return 'ALREADY_DEFENDING';
      if (!hand.includes(action.card)) return 'CARD_NOT_IN_HAND';
      if (rankOf(action.card) !== rankOf(first.attack)) return 'WRONG_RANK';
      return state.table.length + 1 > limitAfterTransfer(state) ? 'LIMIT_REACHED' : null;
    }
    case 'take':
      if (!isDefender) return 'NOT_YOUR_TURN';
      if (state.taking) return 'ALREADY_TAKING';
      return isOpen(state) ? null : 'NOTHING_TO_TAKE';
    case 'pass':
      if (isDefender) return 'NOT_YOUR_TURN';
      if (state.table.length === 0 || (isOpen(state) && !state.taking)) return 'CANNOT_PASS_YET';
      if (state.passed[player]) return 'ALREADY_PASSED';
      return canThrow(state, player) ? null : 'NOTHING_TO_THROW';
    default:
      return 'UNKNOWN_ACTION';
  }
}

export function limitAfterTransfer(state: GameState): number {
  const next = nextAfter(state, state.defender);
  return boutLimit(state.config, state.bout, at(state.hands, next).length);
}

const canThrow = (state: GameState, player: number): boolean =>
  at(state.hands, player).some((card) => !whyNot(state, player, { type: 'throw', card }));

/** Whose decision the game waits for. Knows all the hands, so it must not leave the server. */
export function waitingFor(state: GameState): number[] {
  if (state.result) return [];
  if (state.table.length === 0) return [state.attacker];
  if (isOpen(state) && !state.taking) return [state.defender];
  return state.hands.flatMap((_, player) =>
    isIn(state, player) && canThrow(state, player) ? [player] : [],
  );
}

/** Every group of one or more cards of the same rank. */
function sameRankGroups(hand: readonly Card[]): Card[][] {
  const groups: Card[][] = [];
  for (const card of hand) {
    const longer = groups
      .filter(([first]) => first && rankOf(first) === rankOf(card))
      .map((group) => [...group, card]);
    groups.push([card], ...longer);
  }
  return groups;
}

export function legalActions(state: GameState, player: number): Action[] {
  if (state.result || !isIn(state, player)) return [];
  const hand = at(state.hands, player);
  const options: Action[] =
    state.table.length === 0
      ? sameRankGroups(hand).map((cards) => ({ type: 'attack', cards }))
      : [
          ...hand.flatMap((card): Action[] => [
            { type: 'throw', card },
            { type: 'transfer', card },
            ...state.table.map(({ attack }): Action => ({ type: 'defend', against: attack, card })),
          ]),
          { type: 'take' },
          { type: 'pass' },
        ];
  return options.filter((action) => !whyNot(state, player, action));
}

/** What to do for a player whose time is over, or null when nobody waits for this player. */
export function timeoutAction(state: GameState, player: number): Action | null {
  if (!waitingFor(state).includes(player)) return null;
  if (state.table.length === 0) {
    const card = at([...at(state.hands, player)].sort(byCost(state.trump)), 0);
    return { type: 'attack', cards: [card] };
  }
  return { type: player === state.defender ? 'take' : 'pass' };
}
