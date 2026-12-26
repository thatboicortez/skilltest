import { APP_NAME } from '../config.ts';
import { ru } from '../locales/ru.ts';
import { actions } from '../store.ts';
import { CardFace } from '../ui/art.tsx';

export function Home() {
  return (
    <main className="screen home">
      <div className="hero">
        <p className="hero-app">{APP_NAME}</p>
        <h1>{ru.durak}</h1>
        <p className="hero-about">{ru.cardGame}</p>
        <div className="hero-cards">
          <CardFace card="6c" className="hero-left" />
          <CardFace card="Ks" className="hero-right" />
          <CardFace card="Ah" className="hero-middle" />
        </div>
      </div>
      <div className="home-actions">
        <button type="button" className="button bone large" onClick={actions.setup}>
          {ru.playWithBot}
        </button>
      </div>
    </main>
  );
}
