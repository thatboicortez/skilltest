import type { ReactNode } from 'react';
import { colorOf, type FaceKind, type Person } from '../data/people.ts';
import { COLOR } from './colors.ts';
import { rem } from './rem.ts';

const LINE = {
  fill: 'none',
  stroke: COLOR.ink,
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const Eyes = ({ y = 32 }: { y?: number }) => (
  <g fill={COLOR.ink}>
    <circle cx="22" cy={y} r="3" />
    <circle cx="38" cy={y} r="3" />
  </g>
);
const Cap = () => <path d="M8 24C14 6 46 6 52 24Z" fill={COLOR.ink} />;
const Fringe = () => (
  <path d="M4 27C5 12 16 1 30 1s25 11 26 26L46 20l-7 7-9-8-9 8-7-7z" fill={COLOR.ink} />
);
const Glasses = () => (
  <g {...LINE}>
    <circle cx="21" cy="28" r="8" />
    <circle cx="39" cy="28" r="8" />
    <path d="M29 28h2" />
  </g>
);

const FEATURES: Record<FaceKind | 'bot', () => ReactNode> = {
  cap: () => (
    <>
      <Cap />
      <Eyes />
      <path d="M22 42c5 4 11 4 16 0" {...LINE} />
    </>
  ),
  glasses: () => (
    <>
      <Glasses />
      <path d="M24 44h12" {...LINE} />
    </>
  ),
  angry: () => (
    <>
      <path d="M16 24l9 3M44 24l-9 3" {...LINE} />
      <Eyes />
      <path d="M21 41c5 6 13 6 18 0z" fill={COLOR.ink} />
    </>
  ),
  wink: () => (
    <>
      <circle cx="21" cy="28" r="3.2" fill={COLOR.ink} />
      <path d="M34 29c2.5-2.5 6-2.5 8.5 0M20 39c5 7 15 7 20-1" {...LINE} />
    </>
  ),
  sleepy: () => (
    <>
      <path d="M15 29c3 3 7 3 10 0M35 29c3 3 7 3 10 0" {...LINE} />
      <circle cx="30" cy="43" r="3.5" {...LINE} />
    </>
  ),
  shock: () => (
    <>
      <circle cx="20" cy="27" r="7" {...LINE} />
      <circle cx="40" cy="27" r="7" {...LINE} />
      <circle cx="20" cy="27" r="2" fill={COLOR.ink} />
      <circle cx="40" cy="27" r="2" fill={COLOR.ink} />
      <ellipse cx="30" cy="45" rx="4" ry="5" fill={COLOR.ink} />
    </>
  ),
  stache: () => (
    <>
      <Eyes y={27} />
      <path
        d="M30 38c-3-4-8-3-10 0-1 2-4 3-7 1 2 7 12 8 17 2 5 6 15 5 17-2-3 2-6 1-7-1-2-3-7-4-10 0z"
        fill={COLOR.ink}
      />
    </>
  ),
  fringe: () => (
    <>
      <Fringe />
      <Eyes y={34} />
      <path d="M23 44c4 3 10 3 14 0" {...LINE} />
    </>
  ),
  bot: () => (
    <>
      <rect x="16" y="25" width="8" height="10" rx="2" fill={COLOR.ink} />
      <rect x="36" y="25" width="8" height="10" rx="2" fill={COLOR.ink} />
      <path d="M20 46h20M26 43v6M34 43v6" {...LINE} />
    </>
  ),
};

/** Eyes, mouth and hair without the head, on a 60 x 60 square. */
export function Features({ face }: { face: Person['face'] }) {
  const Draw = FEATURES[face];
  return <Draw />;
}

/** The same person after a lost game. */
export function SadFeatures({ face }: { face: Person['face'] }) {
  return (
    <>
      {face === 'cap' && <Cap />}
      {face === 'fringe' && <Fringe />}
      {face === 'glasses' ? (
        <Glasses />
      ) : (
        <g className="blink">
          <Eyes />
        </g>
      )}
      <path className="mouth-sad" d="M21 46c5-6 13-6 18 0" {...LINE} />
    </>
  );
}

export function Face({ person, size }: { person: Person; size: number | string }) {
  const color = colorOf(person);
  const side = typeof size === 'number' ? rem(size) : size;
  return (
    <svg
      aria-hidden="true"
      style={{ width: side, height: side }}
      viewBox="0 0 60 60"
      className="face"
    >
      {person.face === 'bot' ? (
        <>
          <path d="M30 12V4" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <circle cx="30" cy="5" r="4" fill={color} />
          <rect x="4" y="11" width="52" height="47" rx="13" fill={color} />
        </>
      ) : (
        <circle cx="30" cy="30" r="30" fill={color} />
      )}
      <Features face={person.face} />
    </svg>
  );
}
