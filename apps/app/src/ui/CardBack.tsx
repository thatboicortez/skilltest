import type { ReactNode } from 'react';
import type { BackKind } from '../data/backs.ts';
import { useApp } from '../store.ts';
import { Hat, SuitShape } from './art.tsx';
import { COLOR } from './colors.ts';

const BLACK = '#000';

/** The upper half and the same one upside down, as on real cards. */
const Twice = ({ children }: { children: ReactNode }) => (
  <>
    {children}
    <g transform="rotate(180 50 70.5)">{children}</g>
  </>
);

const Frame = (props: { inset: number; r: number; color: string; width: number }) => (
  <rect
    x={props.inset}
    y={props.inset}
    width={100 - 2 * props.inset}
    height={141 - 2 * props.inset}
    rx={props.r}
    fill="none"
    stroke={props.color}
    strokeWidth={props.width}
  />
);

function star(points: number, outer: number, inner: number, turn = 0): string {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const angle = (Math.PI * i) / points + turn;
    const radius = i % 2 ? inner : outer;
    return `${(50 + radius * Math.sin(angle)).toFixed(1)} ${(70.5 - radius * Math.cos(angle)).toFixed(1)}`;
  });
  return `M${corners.join('L')}Z`;
}

const HALF_TURN = Math.PI / 12;
const SUIT_ORDER = ['s', 'h', 'c', 'd'] as const;
const DIAMONDS = [COLOR.yellow, COLOR.lilac, COLOR.mint, COLOR.flame, COLOR.blue, COLOR.pink];

const ART: Record<BackKind, { color: string; draw: () => ReactNode }> = {
  rhombus: {
    color: COLOR.flame,
    draw: () => (
      <g fill="none" stroke={COLOR.ink} strokeWidth="5" transform="translate(0 .5)">
        <path d="M50 26L80 70 50 114 20 70Z" />
        <path d="M50 48L65 70 50 92 35 70Z" fill={COLOR.ink} />
      </g>
    ),
  },
  hats: {
    color: COLOR.flame,
    draw: () => (
      <>
        <Frame inset={6.5} r={11} color={COLOR.ink} width={2.6} />
        <Twice>
          <g transform="translate(9.5 28.5) scale(.27)">
            <Hat side={COLOR.bone} middle={COLOR.yellow} band={COLOR.blue} />
          </g>
        </Twice>
      </>
    ),
  },
  suits: {
    color: COLOR.ink,
    draw: () =>
      Array.from({ length: 12 }, (_, i) => {
        const w = 100 / 3;
        const h = 35.25;
        const column = i % 3;
        const row = Math.floor(i / 3);
        const orange = (column + row) % 2 === 0;
        return (
          <g key={i}>
            {orange && <rect x={w * column} y={h * row} width={w} height={h} fill={COLOR.flame} />}
            <g
              fill={orange ? COLOR.ink : COLOR.bone}
              transform={`translate(${w * (column + 0.5)} ${h * (row + 0.5)}) rotate(${row > 1 ? 180 : 0}) translate(-12 -12)`}
            >
              <SuitShape suit={SUIT_ORDER[i % 4] ?? 's'} />
            </g>
          </g>
        );
      }),
  },
  collar: {
    color: COLOR.flame,
    draw: () => (
      <>
        <path d={star(12, 92, 62)} fill={COLOR.ink} />
        <path d={star(12, 66, 44, HALF_TURN)} fill={COLOR.yellow} />
        <path d={star(12, 47, 31)} fill={COLOR.blue} />
        <path d={star(12, 32, 20, HALF_TURN)} fill={COLOR.bone} />
        <circle cx="50" cy="70.5" r="12" fill={COLOR.ink} />
        <circle cx="50" cy="70.5" r="5" fill={COLOR.flame} />
      </>
    ),
  },
  black: { color: BLACK, draw: () => <Frame inset={13} r={7} color={COLOR.bone} width={1.8} /> },
  stripes: {
    color: BLACK,
    draw: () => (
      <>
        <clipPath id="stripes">
          <rect x="9" y="9" width="82" height="123" rx="9" />
        </clipPath>
        <g clipPath="url(#stripes)" stroke={COLOR.bone}>
          {Array.from({ length: 15 }, (_, i) => {
            const start = 120.5 + (i - 7) * 13.6;
            return (
              <path
                key={i}
                d={`M${start + 10} -10L${start - 151} 151`}
                strokeWidth={1.6 + 4.6 * (1 - Math.abs(i - 7) / 7)}
              />
            );
          })}
        </g>
      </>
    ),
  },
  line: {
    color: BLACK,
    draw: () => (
      <>
        <Frame inset={6.5} r={10.5} color={COLOR.bone} width={1.5} />
        <Twice>
          <g
            transform="translate(9.5 28.5) scale(.27)"
            fill="none"
            stroke={COLOR.bone}
            strokeWidth="5.5"
            strokeLinejoin="round"
          >
            <path d="M112 82C106 38 40 40 22 78 50 74 66 92 72 126M188 82C194 38 260 40 278 78 250 74 234 92 228 126M124 126L112 82C118 44 134 22 150 12 166 22 182 44 188 82L176 126" />
            <rect x="66" y="126" width="168" height="24" rx="12" />
            <g fill={COLOR.bone} stroke="none">
              <circle cx="22" cy="82" r="12" />
              <circle cx="278" cy="82" r="12" />
              <circle cx="150" cy="14" r="12" />
            </g>
          </g>
        </Twice>
      </>
    ),
  },
  spiral: {
    color: COLOR.bone,
    draw: () =>
      Array.from({ length: 13 }, (_, i) => (
        <rect
          key={i}
          x="-50"
          y="-70.5"
          width="100"
          height="141"
          rx="14"
          fill={i % 2 ? COLOR.bone : BLACK}
          transform={`translate(50 70.5) rotate(${i * 11}) scale(${(1.42 * 0.8 ** i).toFixed(4)})`}
        />
      )),
  },
  harlequin: {
    color: BLACK,
    draw: () =>
      Array.from({ length: 45 }, (_, i) => {
        const row = Math.floor(i / 5);
        const column = i % 5;
        const x = column * 25 + (row % 2 ? 12.5 : 0);
        const y = row * 17.625;
        return (
          <path
            key={i}
            d={`M${x} ${y - 15.6}L${x + 11} ${y} ${x} ${y + 15.6} ${x - 11} ${y}Z`}
            fill={DIAMONDS[(column * 2 + row * 5 + (row >> 1)) % 6]}
          />
        );
      }),
  },
};

const isDark = (kind: BackKind): boolean => ART[kind].color === BLACK;

/** Without `kind` it is the back the player has chosen. Everyone sees only their own choice. */
export function CardBack({ kind, className = '' }: { kind?: BackKind; className?: string }) {
  const chosen = useApp((state) => state.profile.back);
  const shown = kind ?? chosen;
  const { color, draw: Draw } = ART[shown];
  return (
    <span
      aria-hidden="true"
      className={`card-back ${isDark(shown) ? 'back-dark' : ''} ${className}`}
    >
      <svg viewBox="0 0 100 141">
        <rect width="100" height="141" fill={color} />
        <Draw />
      </svg>
    </span>
  );
}
