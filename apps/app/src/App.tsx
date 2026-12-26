import { MotionConfig } from 'motion/react';
import type { ComponentType } from 'react';
import { Catalog } from './screens/Catalog.tsx';
import { Companies } from './screens/Companies.tsx';
import { Company } from './screens/Company.tsx';
import { BuyBack, Decks } from './screens/Decks.tsx';
import { End } from './screens/End.tsx';
import { FaceEditor } from './screens/FaceEditor.tsx';
import { Game } from './screens/Game.tsx';
import { Games } from './screens/Games.tsx';
import { Lobby } from './screens/Lobby.tsx';
import { NewTable } from './screens/NewTable.tsx';
import { Profile } from './screens/Profile.tsx';
import { Rules } from './screens/Rules.tsx';
import { Setup } from './screens/Setup.tsx';
import { useApp, type Screen } from './store.ts';
import { Notice } from './ui/Notice.tsx';
import { TurnPhone } from './ui/TurnPhone.tsx';

const SCREENS: Record<Screen, ComponentType> = {
  games: Games,
  catalog: Catalog,
  rules: Rules,
  companies: Companies,
  company: Company,
  profile: Profile,
  face: FaceEditor,
  decks: Decks,
  buy: BuyBack,
  newTable: NewTable,
  lobby: Lobby,
  setup: Setup,
  game: Game,
  end: End,
};

export function App() {
  const name = useApp((state) => state.screen);
  const Screen = SCREENS[name];
  return (
    <MotionConfig reducedMotion="user">
      <Screen key={name} />
      <Notice />
      <TurnPhone />
    </MotionConfig>
  );
}
