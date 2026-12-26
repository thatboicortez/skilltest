import { ru } from '../locales/ru.ts';
import { actions, useApp } from '../store.ts';
import { FiveInFirstBout, LevelChoice, ModeChoice, PlayersChoice } from '../ui/TableOptions.tsx';
import { TopBar } from '../ui/TopBar.tsx';

export function Setup() {
  const players = useApp((state) => state.config.players);
  return (
    <main className="screen setup">
      <TopBar title={ru.newGame} />
      <div className="setup-body">
        <ModeChoice />
        <LevelChoice />
        <PlayersChoice hint={ru.playersAbout(players - 1)} />
        <FiveInFirstBout />
      </div>
      <button type="button" className="button flame large" onClick={actions.startWithBots}>
        {ru.start}
      </button>
    </main>
  );
}
