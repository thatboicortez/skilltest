import type { CSSProperties } from 'react';
import type { Clock } from '../game/localTable.ts';
import { ru } from '../locales/ru.ts';

/** The browser moves the line itself, so nothing is drawn again every second. */
const timing = ({ total, left, running }: Clock): CSSProperties => ({
  animationDuration: `${total}ms`,
  animationDelay: `${left - total}ms`,
  animationPlayState: running ? 'running' : 'paused',
});
const keyOf = ({ id, left }: Clock): string => `${id}-${left}`;

export function TimeLine({ clock, top }: { clock: Clock; top: number }) {
  return (
    <div className="time-line" role="timer" aria-label={ru.yourTime} style={{ top }}>
      <div key={keyOf(clock)} style={timing(clock)} />
    </div>
  );
}

export function TimeRing({ clock, size }: { clock: Clock; size: number }) {
  const radius = size / 2 + 4.5;
  const box = 2 * radius + 4;
  const circle = { cx: box / 2, cy: box / 2, r: radius };
  return (
    <svg
      aria-hidden="true"
      className="time-ring"
      width={box}
      height={box}
      style={{ left: (size - box) / 2, top: (size - box) / 2 }}
    >
      <circle {...circle} />
      <circle
        key={keyOf(clock)}
        {...circle}
        className="time-left"
        pathLength="100"
        transform={`rotate(-90 ${box / 2} ${box / 2})`}
        style={timing(clock)}
      />
    </svg>
  );
}
