import { useEffect, useRef, useState } from 'react';
import { layoutFor } from '../game/layout.ts';
import { ru } from '../locales/ru.ts';
import { actions, ME, useApp } from '../store.ts';
import { BackIcon } from '../ui/art.tsx';
import { BoutStatus } from '../ui/BoutStatus.tsx';
import { Cards } from '../ui/Cards.tsx';
import { Controls } from '../ui/Controls.tsx';
import { LeaveDialog } from '../ui/LeaveDialog.tsx';
import { Seats } from '../ui/Seats.tsx';
import { Stock } from '../ui/Stock.tsx';
import { TimeLine } from '../ui/Time.tsx';
import { useSize } from '../ui/useSize.ts';

const REFUSAL_TIME = 3_200;

export function Game() {
  const board = useRef<HTMLDivElement>(null);
  const size = useSize(board);
  const frame = useApp((state) => state.frame);
  const refusal = useApp((state) => state.refusal);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const onChange = () => (document.hidden ? actions.pause() : actions.resume());
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  useEffect(() => {
    if (!refusal) return;
    const timer = setTimeout(actions.hideRefusal, REFUSAL_TIME);
    return () => clearTimeout(timer);
  }, [refusal]);

  const view = frame?.view;
  const layout =
    size &&
    view &&
    layoutFor(size, {
      opponents: view.config.players - 1,
      hand: view.hand.length,
      pairs: Math.max(1, view.table.length),
    });

  const askToLeave = () => {
    actions.pause();
    setLeaving(true);
  };
  const stay = () => {
    setLeaving(false);
    if (!document.hidden) actions.resume();
  };

  return (
    <main className="screen game">
      <div ref={board} className="board">
        <header className="top-bar">
          <button type="button" className="round" aria-label={ru.leaveGame} onClick={askToLeave}>
            <BackIcon />
          </button>
          <div>
            <h1>{ru.newGame}</h1>
            {view && (
              <p>
                {ru.modes[view.config.mode].name}, {ru.deckOf36}
              </p>
            )}
          </div>
          <span />
        </header>
        {layout && view && (
          <>
            <div
              className="table"
              style={{
                left: layout.table.x,
                top: layout.table.y,
                width: layout.table.w,
                height: layout.table.h,
              }}
            />
            <Stock view={view} place={layout.stock} />
            <Seats view={view} clock={frame.clock} seat={layout.seat} />
            <Cards view={view} layout={layout} board={board} />
            <BoutStatus frame={frame} top={layout.table.y + layout.table.h} />
            {refusal && (
              <p
                key={refusal.id}
                role="status"
                className="refusal"
                style={{ bottom: `calc(100% - ${layout.handTop + 6}px)` }}
              >
                {ru.refusal(refusal)}
              </p>
            )}
            {frame.clock && view.waiting.includes(ME) && view.legal.length > 0 && (
              <TimeLine clock={frame.clock} top={layout.barTop} />
            )}
            <Controls view={view} top={layout.buttonsTop} />
          </>
        )}
      </div>
      <LeaveDialog open={leaving} onStay={stay} />
    </main>
  );
}
