import { colorOf } from '../data/people.ts';
import { ru } from '../locales/ru.ts';
import { actions, useApp } from '../store.ts';
import { NextIcon, PlusIcon } from '../ui/art.tsx';
import { Face, Features } from '../ui/faces.tsx';
import { Tabs } from '../ui/Tabs.tsx';

export function Companies() {
  const companies = useApp((state) => state.companies);
  const open = companies.filter(({ waiting }) => waiting.length > 0);
  return (
    <main className="screen">
      <div className="scroll padded">
        <header className="root-head">
          <h1>{ru.companies}</h1>
          <button
            type="button"
            className="round"
            aria-label={ru.createCompany}
            onClick={() => actions.open('newTable')}
          >
            <PlusIcon />
          </button>
        </header>
        {open.map(({ id, name, picture, mode, waiting, players }) => (
          <section key={id} className="company-open" style={{ '--company': colorOf(picture) }}>
            <svg aria-hidden="true" viewBox="0 0 60 60">
              <Features face={picture.face} />
            </svg>
            <button type="button" className="company-name" onClick={() => actions.openCompany(id)}>
              <h2>{name}</h2>
              <span>{ru.durakMode(mode)}</span>
              <span>{ru.atTable(waiting.length, players)}</span>
            </button>
            <button type="button" className="button ink" onClick={() => actions.joinCompany(id)}>
              {ru.join}
            </button>
          </section>
        ))}
        <ul className="company-list">
          {companies
            .filter((company) => !open.includes(company))
            .map(({ id, name, picture, lastGame }) => (
              <li key={id}>
                <button type="button" onClick={() => actions.openCompany(id)}>
                  <Face person={picture} size={48} />
                  <span>
                    <strong>{name}</strong>
                    <span className="hint">{ru.lastGame(lastGame)}</span>
                  </span>
                  <NextIcon />
                </button>
              </li>
            ))}
        </ul>
      </div>
      <Tabs current="companies" />
    </main>
  );
}
