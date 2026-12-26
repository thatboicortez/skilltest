import type { Card, GameEvent, PlayerView } from '@durak/engine';
import type { Clock, Update } from './localTable.ts';

/** Where the cards go when they leave the table. */
export type Leaving = { to: 'discard' } | { to: 'player'; player: number };

export type Outcome = { type: 'beaten' } | { type: 'took'; player: number };

export interface Frame {
  view: PlayerView;
  clock: Clock | null;
  /** null while no bout ends. */
  leaving: Leaving | null;
  /** Shown on the table when a bout ends. */
  outcome: Outcome | null;
  /** Cards that others take from the deck. */
  drawn: { player: number; count: number }[];
  /** How long to show it before the next one. */
  hold: number;
}

const SEE_LAST_CARD = 1_300;
const SEE_DECISION = 1_000;

/**
 * The last card of a bout and the empty table come in one update.
 * It becomes two frames, so the player sees that card on the table.
 */
export function framesOf(before: PlayerView | null, { view, events, clock }: Update): Frame[] {
  const took = events.find((event) => event.type === 'took');
  const ended = took ?? events.find((event) => event.type === 'beaten');
  const drawn = events.flatMap((event) =>
    event.type === 'drew' && event.player !== view.me
      ? [{ player: event.player, count: event.count }]
      : [],
  );
  const last: Frame = {
    view,
    clock,
    leaving: took ? { to: 'player', player: took.player } : ended ? { to: 'discard' } : null,
    outcome: null,
    drawn,
    hold: 0,
  };
  if (!before || !ended) return [last];
  const played = events.some(({ type }) => type === 'played');
  return [
    {
      view: withPlayedCards(before, events),
      clock: null,
      leaving: null,
      outcome: took ? { type: 'took', player: took.player } : { type: 'beaten' },
      drawn: [],
      hold: played ? SEE_LAST_CARD : SEE_DECISION,
    },
    last,
  ];
}

function withPlayedCards(before: PlayerView, events: GameEvent[]): PlayerView {
  const table = before.table.map((pair) => ({ ...pair }));
  const handCounts = [...before.handCounts];
  const played = new Set<Card>();
  let { taking } = before;
  for (const event of events) {
    if (event.type === 'taking') taking = true;
    if (event.type !== 'played') continue;
    const { player, card } = event;
    played.add(card);
    handCounts[player] = (handCounts[player] ?? 1) - 1;
    const pair = event.as === 'defend' && table.find(({ attack }) => attack === event.against);
    if (pair) pair.defense = card;
    else table.push({ attack: card, by: player, defense: null });
  }
  return {
    ...before,
    table,
    handCounts,
    taking,
    hand: before.hand.filter((card) => !played.has(card)),
    legal: [],
    waiting: [],
  };
}
