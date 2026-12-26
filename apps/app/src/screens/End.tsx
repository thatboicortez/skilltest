import { byCost } from '@durak/engine';
import { ru } from '../locales/ru.ts';
import { actions, ME, useApp, type Score } from '../store.ts';
import { Face } from '../ui/art.tsx';
import { DrawArt, FoolBot, FoolHand } from '../ui/FoolArt.tsx';
import { nameOf } from '../ui/names.ts';

export function End() {
  const view = useApp((state) => state.frame?.view);
  const scores = useApp((state) => state.scores);
  if (!view?.result) return null;
  const { fool, winner } = view.result;
  const players = view.config.players;
  const hand = [...view.hand].sort(byCost(view.trump));

  const look =
    fool === null
      ? {
          kind: 'draw',
          title: ru.draw,
          text: ru.drawAbout,
          art: <DrawArt last={view.out.slice(-2).map((seat) => ({ bot: seat !== ME }))} />,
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
            title: ru.isFool(nameOf(fool, players)),
            text: ru.yourPlace(view.out.indexOf(ME)),
            art: <FoolBot />,
          };

  return (
    <main className={`screen end end-${look.kind}`}>
      <div className="end-title">
        <h1>{look.title}</h1>
        <p>{look.text}</p>
      </div>
      <div className="end-art">{look.art}</div>
      <Statistics scores={scores} winner={winner} fool={fool} />
      <div className="end-actions">
        <button type="button" className="button large" onClick={actions.rematch}>
          {ru.rematch}
        </button>
        <button type="button" className="link" onClick={actions.home}>
          {ru.home}
        </button>
      </div>
    </main>
  );
}

interface StatisticsProps {
  scores: readonly Score[];
  winner: number | null;
  fool: number | null;
}

/** Order from docs/RULES.md: a win is +1, a fool is -1, then who was a fool less often. */
function Statistics({ scores, winner, fool }: StatisticsProps) {
  const rows = scores
    .map((score, seat) => ({ ...score, seat }))
    .sort((a, b) => b.wins - b.fools - (a.wins - a.fools) || a.fools - b.fools);
  return (
    <table className="statistics">
      <thead>
        <tr>
          <th scope="col">{ru.statistics}</th>
          <th scope="col">{ru.games}</th>
          <th scope="col">{ru.wins}</th>
          <th scope="col">{ru.fool}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ seat, games, wins, fools }) => (
          <tr key={seat} className={seat === ME ? 'mine' : ''}>
            <th scope="row">
              <span>
                <Face bot={seat !== ME} size={24} />
                {nameOf(seat, scores.length)}
              </span>
            </th>
            <td className="quiet">{games}</td>
            <td className={winner === seat ? 'won' : ''}>{wins}</td>
            <td className={fool === seat ? 'lost' : ''}>{fools}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
