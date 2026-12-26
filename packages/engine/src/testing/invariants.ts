import type { Memory } from '../bots/memory.ts';
import { DECK, beats, rankOf } from '../cards.ts';
import { waitingFor } from '../legal.ts';
import { tableCards } from '../table.ts';
import type { GameState } from '../types.ts';
import { viewFor } from '../view.ts';

const REAL_CARDS: ReadonlySet<string> = new Set(DECK);

function must(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

/** Things that are true after every move of every game. */
export function checkState(state: GameState): void {
  const all = [...state.deck, ...state.discard, ...state.hands.flat(), ...tableCards(state)];
  must(all.length === 36, `${all.length} cards instead of 36`);
  must(new Set(all).size === 36, 'a card is repeated');
  must(
    all.every((card) => REAL_CARDS.has(card)),
    'an unknown card',
  );

  const open = state.table.filter((pair) => !pair.defense).length;
  const defenderCards = state.hands[state.defender]?.length ?? 0;
  must(state.table.length <= (state.bout === 1 ? 5 : 6), 'too many attack cards');
  must(state.table.length <= state.limit, 'over the limit');
  must(state.taking || open <= defenderCards, 'more open attacks than cards to beat them');
  for (const { attack, defense } of state.table) {
    if (defense) must(beats(defense, attack, state.trump), `${defense} does not beat ${attack}`);
  }

  if (state.result) {
    const holders = state.hands.flatMap((hand, player) => (hand.length > 0 ? [player] : []));
    must(state.table.length === 0 && state.deck.length === 0, 'the game is over too early');
    must(holders.length <= 1 && (holders[0] ?? null) === state.result.fool, 'wrong fool');
    return;
  }
  must(state.attacker !== state.defender, 'the attacker defends');
  must(!state.out.includes(state.attacker), 'the attacker is out');
  must(!state.out.includes(state.defender), 'the defender is out');
  must(waitingFor(state).length > 0, 'nobody can move');
  if (state.table.length === 0 && state.deck.length > 0) {
    must(
      state.hands.every((hand) => hand.length >= 6),
      'somebody did not draw',
    );
  }
}

/** A view must not contain any card its player cannot see. */
export function checkViews(state: GameState): void {
  state.hands.forEach((hand, player) => {
    const visible = new Set<string>([...hand, ...tableCards(state), ...state.deck.slice(-1)]);
    const shown = JSON.stringify(viewFor(state, player)).match(/"(?:10|[6-9JQKA])[shcd]"/g) ?? [];
    for (const card of shown) {
      must(visible.has(card.slice(1, -1)), `player ${player} sees ${card}`);
    }
  });
}

/** Only for the attack: cards on the table have ranks that were there before. */
export function checkRanks(state: GameState): void {
  const [first, ...others] = state.table;
  if (!first) return;
  const ranks = new Set([
    rankOf(first.attack),
    ...state.table.flatMap((pair) => (pair.defense ? [rankOf(pair.defense)] : [])),
  ]);
  for (const { attack } of others) must(ranks.has(rankOf(attack)), `${attack} has a new rank`);
}

/** A bot remembers only what is true, and only cards that were on the table. */
export function checkMemory(state: GameState, memory: Memory): void {
  must([...memory.gone].sort().join() === [...state.discard].sort().join(), 'wrong beaten cards');
  must(memory.deckCount === state.deck.length, 'wrong size of the deck');
  memory.known.forEach((cards, player) => {
    for (const card of cards) {
      must(Boolean(state.hands[player]?.includes(card)), `player ${player} does not hold ${card}`);
    }
  });
}
