import type { RandomInt } from '@durak/engine';
import { seeded } from '@durak/engine/testing/seeded';

/** Every number has the same chance: values from the uneven end of the range are thrown away. */
export const randomInt: RandomInt = (max) => {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  for (;;) {
    const [value = 0] = crypto.getRandomValues(buffer);
    if (value < limit) return value % max;
  }
};

/** For development only: ?seed=5 repeats a game, ?speed=10 makes bots faster. */
export function devOptions(): { random: RandomInt; speed: number } {
  if (!import.meta.env.DEV) return { random: randomInt, speed: 1 };
  const query = new URLSearchParams(location.search);
  const seed = query.get('seed');
  return {
    random: seed ? seeded(Number(seed)) : randomInt,
    speed: Number(query.get('speed')) || 1,
  };
}
