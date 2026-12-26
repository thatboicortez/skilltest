import { peopleOf } from '../data/companies.ts';
import { colorOf, MY_ID } from '../data/people.ts';
import { ru } from '../locales/ru.ts';
import { actions, meOf, useApp } from '../store.ts';
import { PlusIcon } from '../ui/art.tsx';
import { Face, Features } from '../ui/faces.tsx';
import { Statistics } from '../ui/Statistics.tsx';
import { BackButton } from '../ui/TopBar.tsx';

export function Company() {
  const company = useApp(({ companies, companyId }) =>
    companies.find(({ id }) => id === companyId),
  );
  const profile = useApp((state) => state.profile);
  if (!company) return null;
  const { id, name, picture, scores, waiting } = company;
  const [first] = waiting;
  return (
    <main className="screen company" style={{ '--company': colorOf(picture) }}>
      <header>
        <BackButton />
        <button
          type="button"
          className="round"
          aria-label={ru.inviteToCompany}
          onClick={() => actions.notice(ru.later.invite)}
        >
          <PlusIcon />
        </button>
      </header>
      <div className="company-title">
        <h1>{name}</h1>
        <p>{ru.gamesPlayed(scores[MY_ID]?.games ?? 0)}</p>
      </div>
      <div className="company-picture">
        <svg aria-hidden="true" viewBox="0 0 60 60">
          <Features face={picture.face} />
        </svg>
      </div>
      <div className="company-sheet">
        <div className="company-sheet-body">
          <Statistics people={[meOf(profile), ...peopleOf(company, ru.bot)]} scores={scores} />
          {first && (
            <div className="company-waiting">
              <Face person={first} size={40} />
              <p>
                <strong>{ru.alreadyWaiting(waiting.map((person) => person.name))}</strong>
                <span className="hint">{ru.waitingFor}</span>
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          className="button flame large"
          onClick={() => actions.joinCompany(id)}
        >
          {first ? ru.join : ru.createTable}
        </button>
      </div>
    </main>
  );
}
