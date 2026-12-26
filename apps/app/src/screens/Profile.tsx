import type { ReactNode } from 'react';
import { ru } from '../locales/ru.ts';
import { actions, meOf, useApp } from '../store.ts';
import { EditIcon, NextIcon } from '../ui/art.tsx';
import { CardBack } from '../ui/CardBack.tsx';
import { Face } from '../ui/faces.tsx';
import { Tabs } from '../ui/Tabs.tsx';

export function Profile() {
  const profile = useApp((state) => state.profile);
  const { later } = ru;
  return (
    <main className="screen">
      <div className="scroll padded profile">
        <header className="root-head">
          <h1>{ru.profile}</h1>
        </header>
        <button type="button" className="profile-me" onClick={() => actions.open('face')}>
          <Face person={meOf(profile)} size={92} />
          <span>
            <strong>{profile.name}</strong>
            <span className="hint">{ru.editProfile}</span>
          </span>
          <EditIcon />
        </button>
        <button type="button" className="panel panel-back" onClick={() => actions.open('decks')}>
          <span className="two-backs">
            <CardBack />
            <CardBack />
          </span>
          <span>
            <strong>{ru.cardBacks}</strong>
            <span className="hint">{ru.backNames[profile.back]}</span>
          </span>
          <NextIcon />
        </button>
        <div className="panel">
          <Line label={ru.sound} later={later.sound}>
            <span className="switch-track" />
          </Line>
          <Line label={ru.vibration} later={later.vibration}>
            <span className="switch-track" />
          </Line>
          <Line label={ru.invitations} later={later.invitations}>
            <span className="switch-track" />
          </Line>
        </div>
        <div className="panel">
          <Line label={ru.language} later={later.language}>
            {ru.russian}
            <NextIcon />
          </Line>
          <Line label={ru.email} later={later.account}>
            {ru.noEmail}
          </Line>
        </div>
        <div className="profile-links">
          <button type="button" className="link" onClick={() => actions.notice(later.account)}>
            {ru.signOut}
          </button>
          <button
            type="button"
            className="link danger"
            onClick={() => actions.notice(later.account)}
          >
            {ru.deleteAccount}
          </button>
        </div>
      </div>
      <Tabs current="profile" />
    </main>
  );
}

/** Nothing here works yet, so every line only says when it will. */
function Line({ label, later, children }: { label: string; later: string; children: ReactNode }) {
  return (
    <button type="button" className="line" onClick={() => actions.notice(later)}>
      <strong>{label}</strong>
      <span>{children}</span>
    </button>
  );
}
