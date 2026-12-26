import { byPlace, type Scores } from '../data/companies.ts';
import { MY_ID, type Person } from '../data/people.ts';
import { ru } from '../locales/ru.ts';
import { Face } from './faces.tsx';
import { nameOf } from './names.ts';

interface Props {
  people: readonly Person[];
  scores: Scores;
  /** Whose numbers have just changed. */
  winner?: string | undefined;
  fool?: string | undefined;
}

export function Statistics({ people, scores, winner, fool }: Props) {
  const rows = people
    .flatMap((person) => {
      const score = scores[person.id];
      return score ? [{ person, ...score }] : [];
    })
    .sort(byPlace);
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
        {rows.map(({ person, games, wins, fools }) => (
          <tr key={person.id} className={person.id === MY_ID ? 'mine' : ''}>
            <th scope="row">
              <span>
                <Face person={person} size={24} />
                {nameOf(person)}
              </span>
            </th>
            <td className="quiet">{games}</td>
            <td className={winner === person.id ? 'won' : ''}>{wins}</td>
            <td className={fool === person.id ? 'lost' : ''}>{fools}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
