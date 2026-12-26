import { useEffect, useRef, useState } from 'react';
import { canTransfer } from '../game/controls.ts';
import { layoutFor } from '../game/layout.ts';
import { ru } from '../locales/ru.ts';
import { actions, ME, useApp } from '../store.ts';
import { BackIcon } from '../ui/art.tsx';
import { Cards } from '../ui/Cards.tsx';
import { LeaveDialog } from '../ui/LeaveDialog.tsx';
import { Seats } from '../ui/Seats.tsx';
import { Stock } from '../ui/Stock.tsx';
import { TableEdge } from '../ui/TableEdge.tsx';
import { TimeLine } from '../ui/Time.tsx';
import { useSize } from '../ui/useSize.ts';

const HINT_TIME = 3_200;

export function Game() {
  const board = useRef<HTMLDivElement>(null);
  const size = useSize(board);
  const frame = useApp((state) => state.frame);
  const refusal = useApp((state) => state.refusal);
  const dragHint = useApp((state) => state.dragHint);
  const company = useApp((state) => state.table.company);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const onChange = () => (document.hidden ? actions.pause() : actions.resume());
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  useEffect(() => {
    if (!refusal && !dragHint) return;
    const timer = setTimeout(actions.hideHint, HINT_TIME);
    return () => clearTimeout(timer);
  }, [refusal, dragHint]);

  const view = frame?.view;
  const layout =
    size &&
    view &&
    layoutFor(size, {
      opponents: view.config.players - 1,
      hand: view.hand.length,
      // One more place for a card that transfers the attack.
      pairs: Math.max(1, view.table.length + Number(canTransfer(view))),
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
            <h1>{company?.name ?? ru.newGame}</h1>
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
            <TableEdge frame={frame} top={layout.table.y + layout.table.h} />
            {(refusal || dragHint) && (
              <p
                key={refusal?.id ?? dragHint}
                role="status"
                className="refusal"
                style={{ bottom: `calc(100% - ${layout.table.y + layout.table.h - 32}px)` }}
              >
                {refusal ? ru.refusal(refusal) : ru.dragHint}
              </p>
            )}
            {frame.clock && view.waiting.includes(ME) && view.legal.length > 0 && (
              <TimeLine clock={frame.clock} top={layout.barTop} />
            )}
          </>
        )}
      </div>
      <LeaveDialog open={leaving} onStay={stay} />
    </main>
  );
}
