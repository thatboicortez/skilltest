import { beats, byCost, rankOf, strengthOf, suitOf, type Card } from '../cards.ts';
import type { Action } from '../types.ts';
import type { PlayerView } from '../view.ts';

const JACK = strengthOf('Js');
const QUEEN = strengthOf('Qs');

/**
 * Plays by simple rules: beats with the cheapest card and keeps trumps.
 * Sees only the view of its player. null means that it waits.
 */
export function simpleMove(view: PlayerView): Action | null {
  if (view.legal.length === 0) return null;
  if (view.table.length === 0) return attack(view);
  if (view.me === view.defender) return defend(view);
  return throwIn(view);
}

const isTrump = (view: PlayerView, card: Card): boolean => suitOf(card) === view.trump;

function attack(view: PlayerView): Action | null {
  const [cheapest, ...others] = [...view.hand].sort(byCost(view.trump));
  if (!cheapest) return null;
  const same = others.filter((card) => rankOf(card) === rankOf(cheapest) && !isTrump(view, card));
  return { type: 'attack', cards: [cheapest, ...same].slice(0, view.limit) };
}

function defend(view: PlayerView): Action | null {
  const transfer = view.legal.find(
    (action) => action.type === 'transfer' && !isTrump(view, action.card),
  );
  if (transfer) return transfer;

  const plan = planDefense(view);
  const [first] = plan ?? [];
  if (!plan || !first) return view.legal.find((action) => action.type === 'take') ?? null;

  // Early in the game a high trump is worth more than a clean table.
  const wasteful = plan.some(({ card }) => isTrump(view, card) && strengthOf(card) >= QUEEN);
  if (wasteful && view.deckCount > 6 && view.table.length <= 2) return { type: 'take' };
  return first;
}

type Defense = Extract<Action, { type: 'defend' }>;

/** A card for every open attack, or null when some of them cannot be beaten. */
function planDefense(view: PlayerView): Defense[] | null {
  const cost = byCost(view.trump);
  let hand = [...view.hand].sort(cost);
  const plan: Defense[] = [];
  const open = view.table.filter((pair) => !pair.defense).map((pair) => pair.attack);
  // Strong cards first, but plain suits before trumps: they can use the small trumps.
  open.sort(
    (a, b) => Number(isTrump(view, a)) - Number(isTrump(view, b)) || strengthOf(b) - strengthOf(a),
  );
  for (const against of open) {
    const card = hand.find((mine) => beats(mine, against, view.trump));
    if (!card) return null;
    plan.push({ type: 'defend', against, card });
    hand = hand.filter((mine) => mine !== card);
  }
  return plan;
}

function throwIn(view: PlayerView): Action | null {
  const cards = view.legal
    .flatMap((action) => (action.type === 'throw' ? [action.card] : []))
    .sort(byCost(view.trump));
  const [cheapest] = cards;
  if (cheapest) {
    const goesOut = view.deckCount === 0 && view.hand.length === 1;
    const highest = view.deckCount === 0 ? Infinity : JACK;
    if (goesOut || (!isTrump(view, cheapest) && strengthOf(cheapest) <= highest)) {
      return { type: 'throw', card: cheapest };
    }
  }
  return view.legal.find((action) => action.type === 'pass') ?? null;
}
