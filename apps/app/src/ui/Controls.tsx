import type { Card, PlayerView } from '@durak/engine';
import { canPass, canPlayCard, canTake, defenseOf, movesWith } from '../game/controls.ts';
import { ru } from '../locales/ru.ts';
import { actions, ME, useApp } from '../store.ts';

export function Controls({ view, top }: { view: PlayerView; top: number }) {
  const selected = useApp((state) => state.selected);
  const target = useApp((state) => state.target);
  return (
    <div className="controls" style={{ top }}>
      <Buttons view={view} selected={selected} target={target} />
    </div>
  );
}

interface Props {
  view: PlayerView;
  selected: readonly Card[];
  target: Card | null;
}

function Buttons({ view, selected, target }: Props) {
  if (!view.result && view.out.includes(ME)) {
    return (
      <button type="button" className="button control" onClick={actions.skipToEnd}>
        {ru.skip}
      </button>
    );
  }
  if (view.legal.length === 0) return <p className="button off">{waitingText(view)}</p>;

  const play = canPlayCard(view);
  const give = canTake(view)
    ? { label: ru.take, send: () => actions.send({ type: 'take' }) }
    : canPass(view)
      ? { label: ru.pass, send: () => actions.send({ type: 'pass' }) }
      : null;
  if (!play && give) {
    return (
      <button type="button" className="button flame" onClick={give.send}>
        {give.label}
      </button>
    );
  }

  const moves = movesWith(view, selected);
  const transfer = moves.find(({ type }) => type === 'transfer');
  const defend = defenseOf(moves, target);
  const put = moves.find(({ type }) => type === 'attack' || type === 'throw');
  const [card] = selected;
  return (
    <>
      {give && (
        <button type="button" className="button control narrow" onClick={give.send}>
          {give.label}
        </button>
      )}
      {defend && card && (
        <button type="button" className="button flame" onClick={() => actions.send(defend)}>
          {transfer ? ru.beat : ru.beatWith(card)}
        </button>
      )}
      {transfer && (
        <button
          type="button"
          className={`button ${defend ? 'bone' : 'flame'}`}
          onClick={() => actions.send(transfer)}
        >
          {ru.transfer}
        </button>
      )}
      {put && card && (
        <button type="button" className="button flame" onClick={() => actions.send(put)}>
          {put.type === 'attack' ? ru.attackWith(selected) : ru.throwIn(card)}
        </button>
      )}
      {moves.length === 0 && <p className="button off">{ru.chooseCard}</p>}
    </>
  );
}

function waitingText(view: PlayerView): string {
  if (view.defender === ME && view.table.length > 0) return ru.othersThrow;
  return view.waiting.includes(ME) ? ru.nothingToThrow : ru.wait;
}
