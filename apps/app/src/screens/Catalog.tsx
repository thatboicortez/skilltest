import { GAME_IDS } from '../data/games.ts';
import { ru } from '../locales/ru.ts';
import { GameTile } from '../ui/GameTile.tsx';
import { Tabs } from '../ui/Tabs.tsx';
import { TopBar } from '../ui/TopBar.tsx';

export function Catalog() {
  return (
    <main className="screen">
      <div className="scroll padded">
        <TopBar title={ru.allGames} />
        <div className="catalog">
          {GAME_IDS.map((id) => (
            <GameTile key={id} id={id} />
          ))}
        </div>
      </div>
      <Tabs current="games" />
    </main>
  );
}
