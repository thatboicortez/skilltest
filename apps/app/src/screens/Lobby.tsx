import { isBot, MY_ID } from '../data/people.ts';
import { ru } from '../locales/ru.ts';
import { actions, useApp } from '../store.ts';
import { CopyIcon, PlusIcon } from '../ui/art.tsx';
import { CardBack } from '../ui/CardBack.tsx';
import { Face } from '../ui/faces.tsx';
import { nameOf } from '../ui/names.ts';
import { TopBar } from '../ui/TopBar.tsx';

/** Centres of the faces in percent. The player is at the bottom, the others go clockwise. */
const PLACES: Record<number, [number, number][]> = {
  2: [[50, 0]],
  3: [
    [14, 38],
    [86, 38],
  ],
  4: [
    [14, 50],
    [50, 0],
    [86, 50],
  ],
  5: [
    [14, 56],
    [28, 0],
    [72, 0],
    [86, 56],
  ],
  6: [
    [14, 62],
    [16, 8],
    [50, 0],
    [84, 8],
    [86, 62],
  ],
};

export function Lobby() {
  const { company, seats } = useApp((state) => state.table);
  const mode = useApp((state) => state.config.mode);
  const fillWithBots = useApp((state) => state.fillWithBots);
  const withFriends = seats.some((person) => person.id !== MY_ID && !isBot(person));
  const later = () => actions.notice(ru.later.invite);
  return (
    <main className="screen lobby">
      <TopBar title={company?.name ?? ''} />
      <p className="hint">{ru.lobbyMode(mode, seats.length)}</p>
      <div className="lobby-table">
        <span className="two-backs">
          <CardBack />
          <CardBack />
        </span>
        {seats.map((person, seat) => {
          const mine = person.id === MY_ID;
          const free = isBot(person);
          const [x, y] = mine ? [50, 100] : (PLACES[seats.length]?.[seat - 1] ?? [50, 0]);
          return (
            <div key={person.id} className="lobby-seat" style={{ left: `${x}%`, top: `${y}%` }}>
              {free ? (
                <button
                  type="button"
                  className="lobby-free"
                  aria-label={ru.sendLink}
                  onClick={later}
                >
                  <PlusIcon />
                </button>
              ) : (
                <Face person={person} size="var(--face)" />
              )}
              <strong>{free ? ru.seatFree : nameOf(person)}</strong>
              <span>
                {mine && !withFriends
                  ? ru.seatMine
                  : !free
                    ? ru.seatTaken
                    : fillWithBots
                      ? ru.seatBot
                      : ru.seatWaits}
              </span>
            </div>
          );
        })}
      </div>
      <div className="lobby-about">
        <h2>{ru.waitingPlayers}</h2>
        <p>{withFriends ? ru.exampleTable : ru.sendToFriends}</p>
      </div>
      <div className="lobby-actions">
        <div className="row">
          <button type="button" className="button bone" onClick={later}>
            {ru.sendLink}
          </button>
          <button type="button" className="round" aria-label={ru.copyLink} onClick={later}>
            <CopyIcon />
          </button>
        </div>
        <button type="button" className="button flame large" onClick={actions.startTable}>
          {ru.start}
        </button>
      </div>
    </main>
  );
}
