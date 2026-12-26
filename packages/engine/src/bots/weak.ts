import { strengthOf, type Card } from '../cards.ts';
import type { Action, RandomInt } from '../types.ts';
import type { PlayerView } from '../view.ts';

/** Plays like a beginner: looks only at the rank, spends trumps early and often takes. */
export function weakMove(view: PlayerView, random: RandomInt): Action | null {
  const { legal, table, me, defender } = view;
  if (legal.length === 0) return null;
  const pick = <T>(list: readonly T[]): T | undefined => list[random(Math.max(1, list.length))];
  const chance = (percent: number): boolean => random(100) < percent;

  if (table.length === 0) {
    const single = legal.flatMap((a) => (a.type === 'attack' && a.cards.length === 1 ? [a] : []));
    const rank = ({ cards: [card] }: { cards: Card[] }) => (card ? strengthOf(card) : 0);
    const low = [...single].sort((a, b) => rank(a) - rank(b));
    return pick(chance(60) ? low.slice(0, 2) : single) ?? null;
  }
  if (me === defender) {
    const take = legal.find(({ type }) => type === 'take');
    const beating = legal.filter(({ type }) => type === 'defend' || type === 'transfer');
    if (take && chance(12)) return take;
    return pick(beating) ?? take ?? null;
  }
  const throws = legal.filter(({ type }) => type === 'throw');
  const pass = legal.find(({ type }) => type === 'pass');
  return (chance(45) ? pick(throws) : null) ?? pass ?? null;
}
