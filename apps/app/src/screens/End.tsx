import { byCost } from '@durak/engine';
import { ru } from '../locales/ru.ts';
import { actions, ME, useApp } from '../store.ts';
import { DrawArt, FoolHand, FoolOther } from '../ui/FoolArt.tsx';
import { nameOf } from '../ui/names.ts';
import { Statistics } from '../ui/Statistics.tsx';

export function End() {
  const view = useApp((state) => state.frame?.view);
  const { seats, scores, company } = useApp((state) => state.table);
  const companies = useApp((state) => state.companies);
  if (!view?.result) return null;
  const { fool, winner } = view.result;
  const friends = companies.find(({ id }) => id === company?.id)?.friends ?? [];
  const people = [...seats, ...friends.filter(({ id }) => !seats.some((one) => one.id === id))];
  const foolPerson = fool === null ? undefined : seats[fool];
  const hand = [...view.hand].sort(byCost(view.trump));

  const look =
    fool === null
      ? {
          kind: 'draw',
          title: ru.draw,
          text: ru.drawAbout,
          art: <DrawArt last={view.out.slice(-2).flatMap((seat) => seats[seat] ?? [])} />,
        }
      : fool === ME
        ? {
            kind: 'me',
            title: ru.youAreFool,
            text: ru.leftInHand(hand),
            art: <FoolHand cards={hand} />,
          }
        : {
            kind: 'other',
            title: ru.isFool(nameOf(foolPerson)),
            text: ru.yourPlace(view.out.indexOf(ME)),
            art: foolPerson && <FoolOther person={foolPerson} />,
          };

  return (
    <main className={`screen end end-${look.kind}`}>
      <div className="end-title">
        <h1>{look.title}</h1>
        <p>{look.text}</p>
      </div>
      <div className="end-art">{look.art}</div>
      <Statistics
        people={people}
        scores={scores}
        winner={winner === null ? undefined : seats[winner]?.id}
        fool={foolPerson?.id}
      />
      <div className="end-actions">
        <button type="button" className="button large" onClick={actions.rematch}>
          {ru.rematch}
        </button>
        {fool !== null && (
          <button
            type="button"
            className="button share"
            onClick={() => actions.notice(ru.later.share)}
          >
            {ru.share}
          </button>
        )}
        <button type="button" className="link" onClick={() => actions.tab('games')}>
          {ru.home}
        </button>
      </div>
    </main>
  );
}
