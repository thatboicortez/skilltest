import { MotionConfig } from 'motion/react';
import { End } from './screens/End.tsx';
import { Game } from './screens/Game.tsx';
import { Home } from './screens/Home.tsx';
import { Setup } from './screens/Setup.tsx';
import { useApp } from './store.ts';

const SCREENS = { home: Home, setup: Setup, game: Game, end: End };

export function App() {
  const name = useApp((state) => state.screen);
  const Screen = SCREENS[name];
  return (
    <MotionConfig reducedMotion="user">
      <Screen key={name} />
    </MotionConfig>
  );
}
