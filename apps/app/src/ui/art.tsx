import { rankOf, suitOf, type Card, type Suit } from '@durak/engine';
import type { CSSProperties, ReactNode } from 'react';

export const COLOR = {
  ink: '#0c0d10',
  bone: '#f3f0e8',
  flame: '#ff5a36',
  red: '#d93813',
  yellow: '#f2b632',
  blue: '#8fb8ff',
  lilac: '#c3aef7',
  bot: '#8a8d98',
};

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

export function CardBack() {
  const half = (
    <g transform="translate(9.5 28.5) scale(.27)">
      <Hat side={COLOR.bone} middle={COLOR.yellow} band={COLOR.blue} />
    </g>
  );
  return (
    <svg aria-hidden="true" viewBox="0 0 100 141" className="card-back">
      <rect width="100" height="141" fill={COLOR.flame} />
      <rect
        x="6.5"
        y="6.5"
        width="87"
        height="128"
        rx="11"
        fill="none"
        stroke={COLOR.ink}
        strokeWidth="2.6"
      />
      {half}
      <g transform="rotate(180 50 70.5)">{half}</g>
    </svg>
  );
}

/** The player's own face. Other faces come together with friends in stage 3. */
export function MyFeatures() {
  return (
    <>
      <circle cx="21" cy="28" r="3.2" fill={COLOR.ink} />
      <path
        d="M34 29c2.5-2.5 6-2.5 8.5 0M20 39c5 7 15 7 20-1"
        fill="none"
        stroke={COLOR.ink}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  );
}

export function BotFeatures() {
  return (
    <>
      <rect x="16" y="25" width="8" height="10" rx="2" fill={COLOR.ink} />
      <rect x="36" y="25" width="8" height="10" rx="2" fill={COLOR.ink} />
      <path
        d="M20 46h20M26 43v6M34 43v6"
        stroke={COLOR.ink}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  );
}

export function Face({ bot, size }: { bot: boolean; size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 60 60" className="face">
      {bot ? (
        <>
          <path d="M30 12V4" stroke={COLOR.bot} strokeWidth="4" strokeLinecap="round" />
          <circle cx="30" cy="5" r="4" fill={COLOR.bot} />
          <rect x="4" y="11" width="52" height="47" rx="13" fill={COLOR.bot} />
          <BotFeatures />
        </>
      ) : (
        <>
          <circle cx="30" cy="30" r="30" fill={COLOR.lilac} />
          <MyFeatures />
        </>
      )}
    </svg>
  );
}

export function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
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
