import type { PlayerView } from '@durak/engine';
import type { Layout } from '../game/layout.ts';
import type { Clock } from '../game/localTable.ts';
import { ru } from '../locales/ru.ts';
import { Face } from './art.tsx';
import { nameOf } from './names.ts';
import { TimeRing } from './Time.tsx';

interface Props {
  view: PlayerView;
  clock: Clock | null;
  seat: Layout['seat'];
}

export function Seats({ view, clock, seat }: Props) {
  const { players } = view.config;
  return seat.centers.map((center, i) => {
    const player = (view.me + i + 1) % players;
    const count = view.handCounts[player] ?? 0;
    const defends = view.defender === player && !view.result;
    const taking = defends && view.taking;
    const out = view.out.includes(player);
    return (
      <div
        key={player}
        className={`seat ${out ? 'seat-out' : ''}`}
        style={{ left: center, top: seat.top }}
      >
        <div className="seat-face" style={{ width: seat.size, height: seat.size }}>
          <Face bot size={seat.size} />
          {clock && view.waiting.includes(player) && <TimeRing clock={clock} size={seat.size} />}
          {defends && (
            <span className="shield" role="img" aria-label={ru.defends}>
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M12 1.5l9 3.2v6.6c0 5.4-3.7 9.3-9 11.2-5.3-1.9-9-5.8-9-11.2V4.7Z" />
              </svg>
            </span>
          )}
        </div>
        <strong>{nameOf(player, players)}</strong>
        <span className={taking ? 'hot' : ''}>
          {taking ? ru.taking : out ? ru.noCards : ru.cards(count)}
        </span>
      </div>
    );
  });
}
