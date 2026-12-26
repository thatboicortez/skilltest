import type { Card } from '@durak/engine';
import type { ReactNode } from 'react';
import type { GameId } from '../data/games.ts';
import { ru } from '../locales/ru.ts';
import { actions } from '../store.ts';
import { CardFace } from './art.tsx';
import { COLOR } from './colors.ts';
import { rem } from './rem.ts';

const Cards = ({ cards }: { cards: readonly Card[] }) => (
  <span className="tile-cards">
    {cards.map((card) => (
      <CardFace key={card} card={card} compact />
    ))}
  </span>
);
const Word = ({ children }: { children: string }) => (
  <span aria-hidden="true" className="tile-word">
    {children}
  </span>
);

const LINE = {
  fill: 'none',
  stroke: COLOR.ink,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const Doubt = () => (
  <svg aria-hidden="true" style={{ width: rem(70), height: rem(60) }} viewBox="6 10 48 42">
    <path d="M14 19c3-4 8-4 12-1M34 24h11M21 45l17-5" strokeWidth="3.5" {...LINE} />
    <circle cx="21" cy="28" r="3.4" fill={COLOR.ink} />
    <circle cx="39" cy="30" r="3.4" fill={COLOR.ink} />
  </svg>
);

const Goat = () => (
  <svg aria-hidden="true" style={{ width: rem(66), height: rem(66) }} viewBox="0 0 60 60">
    <path
      d="M25 19C22 10 15 5 5 5c1 8 6 15 15 18zM35 19c3-9 10-14 20-14-1 8-6 15-15 18z"
      strokeWidth="4"
      {...LINE}
    />
    <g fill={COLOR.ink}>
      <path d="M17 25L5 28l11 6zM43 25l12 3-11 6z" />
      <path d="M17 19h26l-3 22c-1 5-5 8-10 8s-9-3-10-8z" />
      <path d="M26 49l4 10 4-10z" />
    </g>
    <circle cx="24" cy="29" r="2.6" fill={COLOR.bone} />
    <circle cx="36" cy="29" r="2.6" fill={COLOR.bone} />
  </svg>
);

const TILES: Record<GameId, { color: string; picture: ReactNode }> = {
  durak: { color: COLOR.flame, picture: <Cards cards={['6c', 'Ah', 'Ks']} /> },
  oneHundredOne: { color: COLOR.blue, picture: <Word>101</Word> },
  doubt: { color: COLOR.lilac, picture: <Doubt /> },
  goat: { color: COLOR.mint, picture: <Goat /> },
  poker: { color: COLOR.yellow, picture: <Cards cards={['As', 'Ks', 'Qs']} /> },
  blackjack: { color: COLOR.bone, picture: <Word>21</Word> },
  nine: { color: COLOR.pink, picture: <Cards cards={['8d', '9d', '10d']} /> },
  thousand: { color: '#b9bcc6', picture: <Word>1000</Word> },
};

export function GameTile({ id }: { id: GameId }) {
  const { color, picture } = TILES[id];
  const works = id === 'durak';
  return (
    <button
      type="button"
      className="tile"
      style={{ '--tile': color }}
      onClick={() => (works ? actions.tab('games') : actions.notice(ru.gameLater(id)))}
    >
      {picture}
      <span>
        <strong>{ru.gameNames[id]}</strong>
        <span>{works ? ru.play : ru.soon}</span>
      </span>
    </button>
  );
}
