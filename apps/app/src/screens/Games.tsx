import { GAME_IDS } from '../data/games.ts';
import { ru } from '../locales/ru.ts';
import { actions, useApp } from '../store.ts';
import { CardFace, InfoIcon } from '../ui/art.tsx';
import { Face } from '../ui/faces.tsx';
import { GameTile } from '../ui/GameTile.tsx';
import { Tabs } from '../ui/Tabs.tsx';

export function Games() {
  const table = useApp((state) => state.companies.find(({ waiting }) => waiting.length > 0));
  return (
    <main className="screen">
      <div className="scroll games">
        <div className="hero">
          <div className="hero-text">
            <h1>{ru.durak}</h1>
            <p>
              {ru.gameAbout[0]}
              <br />
              {ru.gameAbout[1]}
            </p>
          </div>
          <div className="hero-cards">
            <CardFace card="6c" className="hero-left" />
            <CardFace card="Ks" className="hero-right" />
            <CardFace card="Ah" className="hero-middle" />
          </div>
          <button
            type="button"
            className="round"
            aria-label={ru.rules.open}
            onClick={() => actions.open('rules')}
          >
            <InfoIcon />
          </button>
        </div>
        <div className="game-actions">
          <button type="button" className="button bone" onClick={() => actions.open('newTable')}>
            {ru.createTable}
          </button>
          <div className="row">
            <button
              type="button"
              className="button control"
              onClick={() => actions.notice(ru.later.online)}
            >
              {ru.playOnline}
            </button>
            <button type="button" className="button control" onClick={() => actions.open('setup')}>
              {ru.playWithBot}
            </button>
          </div>
        </div>
        <div className="section-head">
          <h2>{ru.otherGames}</h2>
          <button type="button" className="link" onClick={() => actions.open('catalog')}>
            {ru.allGames}
          </button>
        </div>
        <div className="shelf">
          {GAME_IDS.slice(1).map((id) => (
            <GameTile key={id} id={id} />
          ))}
        </div>
        {table && (
          <div className="open-table">
            <Face person={table.picture} size={44} />
            <p>
              <strong>{table.name}</strong>
              <span className="hint">{ru.atTable(table.waiting.length, table.players)}</span>
            </p>
            <button
              type="button"
              className="button flame"
              onClick={() => actions.joinCompany(table.id)}
            >
              {ru.enter}
            </button>
          </div>
        )}
      </div>
      <Tabs current="games" />
    </main>
  );
}
