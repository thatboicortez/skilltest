import { rankOf, suitOf, type Card } from '@durak/engine';
import { colorOf, isBot, type Person } from '../data/people.ts';
import { ru } from '../locales/ru.ts';
import { Hat, isRed, SuitShape } from './art.tsx';
import { COLOR } from './colors.ts';
import { Features, SadFeatures } from './faces.tsx';

type Mood = 'sad' | 'annoyed' | 'shocked';
const moodOf = (cards: number): Mood => (cards === 1 ? 'sad' : cards < 5 ? 'annoyed' : 'shocked');

const LINE = {
  fill: 'none',
  stroke: COLOR.bone,
  strokeWidth: 8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const dots = (
  <g className="blink" fill={COLOR.bone}>
    <circle cx="122" cy="192" r="9" />
    <circle cx="178" cy="192" r="9" />
  </g>
);

function Expression({ mood }: { mood: Mood }) {
  if (mood === 'sad') {
    return (
      <>
        {dots}
        <path className="mouth-sad" d="M118 242c18-18 46-18 64 0" {...LINE} />
      </>
    );
  }
  if (mood === 'annoyed') {
    return (
      <>
        {dots}
        <path className="brow-left" d="M104 168l32 11" {...LINE} />
        <path className="brow-right" d="M196 168l-32 11" {...LINE} />
        <clipPath id="mouth-wave">
          <rect x="110" y="215" width="80" height="46" rx="4" />
        </clipPath>
        <g clipPath="url(#mouth-wave)">
          <path
            className="mouth-wave"
            d={`M74 238${'c7-10 13-10 19 0s13 10 19 0'.repeat(5)}`}
            {...LINE}
          />
        </g>
      </>
    );
  }
  return (
    <>
      <g className="blink">
        <g fill="none" stroke={COLOR.bone} strokeWidth="7">
          <circle cx="120" cy="190" r="18" />
          <circle cx="180" cy="190" r="18" />
        </g>
        <g className="pupils" fill={COLOR.bone}>
          <circle cx="120" cy="190" r="6" />
          <circle cx="180" cy="190" r="6" />
        </g>
      </g>
      <ellipse className="mouth-open" cx="150" cy="242" rx="12" ry="17" fill={COLOR.bone} />
    </>
  );
}

const FallingHat = ({ side, middle, band }: { side: string; middle: string; band: string }) => (
  <g className="hat-drop">
    <g className="hat">
      <Hat side={side} middle={middle} band={band} />
    </g>
  </g>
);

/** The lowest card wears the hat, up to five others fan out to the left, the rest is "+2". */
export function FoolHand({ cards }: { cards: readonly Card[] }) {
  const [front, ...rest] = cards;
  if (!front) return null;
  const shown = rest.slice(0, 5);
  const more = rest.length - shown.length;
  const many = shown.length > 3;
  const size = many ? 226 : shown.length > 0 ? 246 : 256;
  const cardWidth = many ? 86 : 108;
  const step = many ? 40 : 50;
  const half = (72 * size) / 300;
  const span = shown.length * step;
  const center = shown.length === 0 ? 195 : Math.min((390 + span) / 2 - 6, 382 - size * 0.47);
  const mood = moodOf(cards.length);
  return (
    <svg
      role="img"
      aria-label={ru.foolPicture}
      viewBox={rest.length > 0 ? '0 0 390 288' : '60 0 270 288'}
      className="fool-art"
    >
      {shown
        .map((card, i) => (
          <g
            key={card}
            transform={`translate(${center - half - (i + 1) * step} ${132 + i * 3}) rotate(${-4 - i * 2.4} ${cardWidth / 2} ${cardWidth * 0.7})`}
          >
            <g className="fan-card" style={{ animationDelay: `${120 + i * 50}ms` }}>
              <SmallCard card={card} width={cardWidth} />
            </g>
          </g>
        ))
        .reverse()}
      <g
        transform={`translate(${center - size / 2} ${10 + (256 - size) / 2}) scale(${size / 300})`}
      >
        <g className={`fool fool-${mood}`}>
          <g transform="rotate(-6 150 190)">
            <rect
              x="78"
              y="104"
              width="144"
              height="204"
              rx="22"
              fill={COLOR.ink}
              stroke={COLOR.bone}
              strokeWidth="12"
              paintOrder="stroke"
            />
            <Expression mood={mood} />
            <g transform="translate(182 268) scale(1.15)" fill={COLOR.bone}>
              <SuitShape suit={suitOf(front)} />
            </g>
            <text x="94" y="294" className="fool-rank" fontSize="30" fill={COLOR.bone}>
              {rankOf(front)}
            </text>
            <FallingHat side={COLOR.flame} middle={COLOR.yellow} band={COLOR.blue} />
          </g>
        </g>
      </g>
      {more > 0 && (
        <g transform={`translate(${Math.max(4, center - half - span - 14)} 232)`}>
          <rect
            width="48"
            height="32"
            rx="16"
            fill={COLOR.flame}
            stroke={COLOR.bone}
            strokeWidth="4"
          />
          <text x="24" y="21.5" textAnchor="middle" className="fool-rank" fontSize="15">
            +{more}
          </text>
        </g>
      )}
    </svg>
  );
}

function SmallCard({ card, width }: { card: Card; width: number }) {
  const color = isRed(card) ? COLOR.red : COLOR.ink;
  return (
    <>
      <rect
        width={width}
        height={width * 1.41}
        rx={width * 0.16}
        fill={COLOR.bone}
        stroke={COLOR.ink}
        strokeWidth="2.5"
      />
      <text
        x={width * 0.1}
        y={width * 0.36}
        className="fool-rank"
        fontSize={width * 0.28}
        fill={color}
      >
        {rankOf(card)}
      </text>
      <g
        fill={color}
        transform={`translate(${width * 0.1} ${width * 0.43}) scale(${(width * 0.21) / 24})`}
      >
        <SuitShape suit={suitOf(card)} />
      </g>
    </>
  );
}

/** Somebody else is the fool: a bot or a friend. */
export function FoolOther({ person }: { person: Person }) {
  return isBot(person) ? <FoolBot /> : <FoolFriend person={person} />;
}

function FoolFriend({ person }: { person: Person }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 300" className="fool-art">
      <g className="fool fool-sad">
        <g transform="translate(48 88) scale(3.4)">
          <SadFeatures face={person.face} />
        </g>
        <g transform="rotate(-5 150 138) translate(0 14)">
          <FallingHat side={COLOR.flame} middle={COLOR.bone} band={COLOR.blue} />
        </g>
      </g>
    </svg>
  );
}

function FoolBot() {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 300" className="fool-art">
      <g className="fool fool-sad">
        <rect x="62" y="122" width="176" height="160" rx="44" fill={COLOR.ink} />
        <g className="blink" fill={COLOR.bone}>
          <rect x="104" y="172" width="26" height="34" rx="7" />
          <rect x="170" y="172" width="26" height="34" rx="7" />
        </g>
        <path className="mouth-sad" d="M116 250c18-18 50-18 68 0" {...LINE} />
        <g transform="rotate(-5 150 138)">
          <FallingHat side={COLOR.flame} middle={COLOR.bone} band={COLOR.blue} />
        </g>
      </g>
    </svg>
  );
}

/** Two faces of the last players and the hat that nobody got. */
export function DrawArt({ last }: { last: readonly Person[] }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 390 260" className="fool-art">
      {last.map((person, i) => (
        <g key={i} transform={`translate(${i ? 212 : 40} 14) rotate(${i ? 9 : -9} 69 97)`}>
          <g className={`sway ${i ? 'late' : ''}`}>
            <rect width="138" height="195" rx="22" fill={colorOf(person)} />
            <g transform="translate(0 28) scale(2.3)">
              <g className={`blink ${i ? 'late' : ''}`}>
                <Features face={person.face} />
              </g>
            </g>
          </g>
        </g>
      ))}
      <g transform="translate(115 156) scale(.533) rotate(9 150 90)">
        <g className="lone-hat">
          <Hat side={COLOR.flame} middle={COLOR.yellow} band={COLOR.bone} />
        </g>
      </g>
    </svg>
  );
}
