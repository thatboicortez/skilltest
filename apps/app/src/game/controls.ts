import { whyNotInView, type Action, type Card, type PlayerView, type Reason } from '@durak/engine';

const cardsOf = (action: Action): Card[] =>
  action.type === 'attack' ? action.cards : 'card' in action ? [action.card] : [];

/** Legal moves with this one card. More cards of the same rank are thrown in one by one. */
export const movesWith = (view: PlayerView, card: Card): Action[] =>
  view.legal.filter((action) => {
    const used = cardsOf(action);
    return used.length === 1 && used[0] === card;
  });

export const canPass = (view: PlayerView): boolean =>
  view.legal.some(({ type }) => type === 'pass');
export const canTake = (view: PlayerView): boolean =>
  view.legal.some(({ type }) => type === 'take');

export interface Refusal {
  reason: Reason;
  card: Card;
  against?: Card;
}

export const isRefusal = (answer: Action | Refusal): answer is Refusal => 'reason' in answer;

/** A place on the table where a card can be dropped. */
export type Target = { attack: Card } | 'transfer';
export interface Near {
  target: Target;
  /** Right under the finger, not only the closest one. */
  touched: boolean;
}

/**
 * The move for a card dropped on the table, `near` is sorted by distance.
 * With one possible move any point of the table is good.
 */
export function moveFor(
  view: PlayerView,
  card: Card,
  near: readonly Near[] = [],
): Action | Refusal {
  const moves = movesWith(view, card);
  const [closest] = near;
  // A finger on a card means exactly that card. Only a transfer is often put right on the attack.
  if (closest?.touched && closest.target !== 'transfer') {
    const onto = moves.some((move) => fits(move, closest.target));
    const other = moves.some(({ type }) => type === 'transfer');
    if (!onto && !other) return refusalFor(view, card, closest.target.attack);
  }
  for (const { target } of near) {
    const move = moves.find((one) => fits(one, target));
    if (move) return move;
  }
  return moves[0] ?? refusalFor(view, card);
}

const fits = (move: Action, target: Target): boolean =>
  target === 'transfer'
    ? move.type === 'transfer'
    : move.type === 'defend' && move.against === target.attack;

export const canTransfer = (view: PlayerView): boolean =>
  view.legal.some(({ type }) => type === 'transfer');

function refusalFor(view: PlayerView, card: Card, onto?: Card): Refusal {
  const fallback: Reason = 'NOT_YOUR_TURN';
  if (view.table.length === 0) {
    return { reason: whyNotInView(view, { type: 'attack', cards: [card] }) ?? fallback, card };
  }
  if (view.me !== view.defender) {
    return { reason: whyNotInView(view, { type: 'throw', card }) ?? fallback, card };
  }
  const against = onto ?? view.table.find((pair) => !pair.defense)?.attack;
  if (!against) return { reason: fallback, card };
  return {
    reason: whyNotInView(view, { type: 'defend', against, card }) ?? fallback,
    card,
    against,
  };
}
