import { rankOf, suitOf, type Card, type Suit } from '@durak/engine';
import type { CSSProperties, ReactNode } from 'react';
import { COLOR } from './colors.ts';
import { rem } from './rem.ts';

const SUIT_PATH: Record<Suit, string> = {
  s: 'M12 2C5 8 2 11 2 14.4 2 17 4 18.8 6.4 18.8 8.2 18.8 9.8 18 10.8 16.6 10.6 19 9.8 20.8 8.4 22H15.6C14.2 20.8 13.4 19 13.2 16.6 14.2 18 15.8 18.8 17.6 18.8 20 18.8 22 17 22 14.4 22 11 19 8 12 2Z',
  h: 'M12 21C5 15 2 11.5 2 7.8 2 4.9 4.2 3 6.8 3 9 3 11 4.3 12 6.4 13 4.3 15 3 17.2 3 19.8 3 22 4.9 22 7.8 22 11.5 19 15 12 21Z',
  d: 'M12 1.5L20.5 12 12 22.5 3.5 12Z',
  c: 'M10.6 11h2.8c0 5 .8 8.6 2.4 11H8.2c1.6-2.4 2.4-6 2.4-11Z',
};

export const isRed = (card: Card): boolean => suitOf(card) === 'h' || suitOf(card) === 'd';

export function SuitShape({ suit }: { suit: Suit }) {
  return (
    <>
      <path d={SUIT_PATH[suit]} />
      {suit === 'c' && (
        <>
          <circle cx="12" cy="6.8" r="4.9" />
          <circle cx="6.6" cy="14" r="4.9" />
          <circle cx="17.4" cy="14" r="4.9" />
        </>
      )}
    </>
  );
}

export function SuitIcon({ suit, className }: { suit: Suit; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <SuitShape suit={suit} />
    </svg>
  );
}

interface FaceProps {
  card: Card;
  /** Bigger rank, no big suit: for small and covered cards. */
  compact?: boolean;
  dim?: boolean;
  selected?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function CardFace({ card, compact, dim, selected, className = '', style }: FaceProps) {
  const classes = ['card', className];
  if (isRed(card)) classes.push('card-red');
  if (compact) classes.push('card-compact');
  if (dim) classes.push('card-dim');
  if (selected) classes.push('card-selected');
  return (
    <span aria-hidden="true" className={classes.join(' ')} style={style}>
      <span className="card-rank">{rankOf(card)}</span>
      <SuitIcon suit={suitOf(card)} className="card-suit" />
      {!compact && <SuitIcon suit={suitOf(card)} className="card-suit-big" />}
    </span>
  );
}

const HAT_SIDE =
  'M72 138C66 92 50 74 22 78 40 40 88 38 112 82 118 44 134 22 150 12 166 22 182 44 188 82 212 38 260 40 278 78 250 74 234 92 228 138Z';
const HAT_MIDDLE = 'M112 82C118 44 134 22 150 12 166 22 182 44 188 82L176 138H124Z';

export function Hat({ side, middle, band }: { side: string; middle: string; band: string }) {
  return (
    <>
      <path d={HAT_SIDE} fill={side} />
      <path d={HAT_MIDDLE} fill={middle} />
      <rect x="66" y="126" width="168" height="24" rx="12" fill={band} />
      <g fill={COLOR.ink}>
        <circle cx="22" cy="82" r="13" />
        <circle cx="278" cy="82" r="13" />
        <circle cx="150" cy="14" r="13" />
      </g>
    </>
  );
}

export function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      style={{ width: rem(size), height: rem(size) }}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const BackIcon = () => (
  <Icon>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
);

export const InfoIcon = () => (
  <Icon size={26}>
    <path d="M12 10.5v8" strokeWidth="3.4" />
    <path d="M12 5v.01" strokeWidth="4.4" />
  </Icon>
);

export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const NextIcon = () => (
  <Icon size={18}>
    <path d="M9 5l7 7-7 7" />
  </Icon>
);

export const EditIcon = () => (
  <Icon size={22}>
    <path d="M5 19l1-4L16 5l3 3L9 18z" />
  </Icon>
);

export const CopyIcon = () => (
  <Icon>
    <path d="M9 9h11v11H9zM15 9V4H4v11h5" />
  </Icon>
);

export const CheckIcon = () => (
  <Icon size={16}>
    <path d="M5 12.5l5 5L19.5 7" strokeWidth="3.5" />
  </Icon>
);
