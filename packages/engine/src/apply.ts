import type { Card } from './cards.ts';
import { limitAfterTransfer, waitingFor, whyNot } from './legal.ts';
import { at, boutLimit, isIn, isOpen, nextAfter, tableCards } from './table.ts';
import type { Action, GameEvent, GameState, Step } from './types.ts';

const HAND = 6;

const copyOf = (state: GameState): GameState => ({
  ...state,
  deck: [...state.deck],
  hands: state.hands.map((hand) => [...hand]),
  discard: [...state.discard],
  table: state.table.map((pair) => ({ ...pair })),
  passed: [...state.passed],
  out: [...state.out],
  lastPlayed: [...state.lastPlayed],
});

/** Never changes the given state. A refused move returns only the reason. */
export function applyAction(before: GameState, player: number, action: Action): Step {
  const reason = whyNot(before, player, action);
  if (reason) return { ok: false, reason };

  const state = copyOf(before);
  const events: GameEvent[] = [];

  switch (action.type) {
    case 'attack':
      for (const card of action.cards) {
        playCard(state, player, card);
        state.table.push({ attack: card, by: player, defense: null });
        events.push({ type: 'played', player, card, as: 'attack' });
      }
      break;
    case 'throw':
      playCard(state, player, action.card);
      state.table.push({ attack: action.card, by: player, defense: null });
      events.push({ type: 'played', player, card: action.card, as: 'throw' });
      break;
    case 'defend': {
      const { card, against } = action;
      playCard(state, player, card);
      for (const pair of state.table) if (pair.attack === against) pair.defense = card;
      events.push({ type: 'played', player, card, as: 'defend', against });
      break;
    }
    case 'transfer':
      state.limit = limitAfterTransfer(state);
      playCard(state, player, action.card);
      state.table.push({ attack: action.card, by: player, defense: null });
      state.attacker = player;
      state.defender = nextAfter(state, player);
      events.push({ type: 'played', player, card: action.card, as: 'transfer' });
      break;
    case 'take':
      state.taking = true;
      events.push({ type: 'taking', player });
      break;
    case 'pass':
      state.passed[player] = true;
      events.push({ type: 'passed', player });
      break;
  }

  // Nothing left to beat and nobody can or wants to throw in.
  if ((state.taking || !isOpen(state)) && waitingFor(state).length === 0) {
    finishBout(state, events);
  }
  return { ok: true, state, events };
}

function playCard(state: GameState, player: number, card: Card): void {
  state.hands[player] = at(state.hands, player).filter((other) => other !== card);
  state.moves += 1;
  state.lastPlayed[player] = state.moves;
  state.passed.fill(false);
}

function finishBout(state: GameState, events: GameEvent[]): void {
  const cards = tableCards(state);
  const { defender, taking } = state;
  if (taking) {
    at(state.hands, defender).push(...cards);
    events.push({ type: 'took', player: defender, cards });
  } else {
    state.discard.push(...cards);
    events.push({ type: 'beaten', cards });
  }
  state.table = [];
  state.taking = false;
  state.passed.fill(false);

  drawCards(state, events);
  leaveGame(state, events);

  const left = state.hands.flatMap((_, player) => (isIn(state, player) ? [player] : []));
  if (left.length <= 1) {
    const fool = left[0] ?? null;
    const drawOfTwo = fool === null && state.config.players === 2;
    state.result = { fool, winner: drawOfTwo ? null : at(state.out, 0) };
    events.push({ type: 'over', result: state.result });
    return;
  }

  state.attacker = !taking && isIn(state, defender) ? defender : nextAfter(state, defender);
  state.defender = nextAfter(state, state.attacker);
  state.bout += 1;
  state.limit = boutLimit(state.config, state.bout, at(state.hands, state.defender).length);
}

/** The lead attacker first, then clockwise, the defender last. */
function drawCards(state: GameState, events: GameEvent[]): void {
  const seats = state.hands.length;
  const clockwise = Array.from({ length: seats }, (_, step) => (state.attacker + step) % seats);
  const order = [...clockwise.filter((player) => player !== state.defender), state.defender];
  for (const player of order) {
    if (!isIn(state, player)) continue;
    const hand = at(state.hands, player);
    const drawn = state.deck.splice(0, Math.max(0, HAND - hand.length));
    if (drawn.length === 0) continue;
    hand.push(...drawn);
    events.push({ type: 'drew', player, count: drawn.length });
  }
}

/** Players without cards leave when the deck is empty. Who played the last card earlier is first. */
function leaveGame(state: GameState, events: GameEvent[]): void {
  if (state.deck.length > 0) return;
  const leaving = state.hands
    .flatMap((hand, player) => (hand.length === 0 && isIn(state, player) ? [player] : []))
    .sort((a, b) => at(state.lastPlayed, a) - at(state.lastPlayed, b));
  for (const player of leaving) {
    state.out.push(player);
    events.push({ type: 'out', player });
  }
}
