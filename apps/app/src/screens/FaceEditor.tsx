import { useState } from 'react';
import { colorOf, FACE_COLORS, FACES } from '../data/people.ts';
import { ru } from '../locales/ru.ts';
import { actions, meOf, useApp } from '../store.ts';
import { COLOR } from '../ui/colors.ts';
import { Face, Features } from '../ui/faces.tsx';
import { BackButton } from '../ui/TopBar.tsx';

export function FaceEditor() {
  const saved = useApp((state) => state.profile);
  const [draft, setDraft] = useState(saved);
  const me = meOf(draft);
  return (
    <form
      className="screen face-editor"
      style={{ '--company': colorOf(me) }}
      onSubmit={(event) => {
        event.preventDefault();
        actions.changeProfile({ ...draft, name: draft.name.trim() || ru.defaultName });
        actions.back();
      }}
    >
      <div className="face-stage">
        <BackButton />
        <svg aria-hidden="true" viewBox="0 0 60 60">
          <Features face={draft.face} />
        </svg>
      </div>
      <div className="scroll padded">
        <h1>{ru.enterName}</h1>
        <input
          className="field"
          aria-label={ru.profileName}
          value={draft.name}
          maxLength={14}
          autoComplete="nickname"
          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        />
        <div className="swatches" role="group" aria-label={ru.color}>
          {FACE_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={ru.colorNames[color]}
              aria-pressed={draft.color === color}
              style={{ background: COLOR[color] }}
              onClick={() => setDraft({ ...draft, color })}
            />
          ))}
        </div>
        <div className="face-choice" role="group" aria-label={ru.face}>
          {FACES.map((face) => (
            <button
              key={face}
              type="button"
              aria-label={ru.faceNames[face]}
              aria-pressed={draft.face === face}
              onClick={() => setDraft({ ...draft, face })}
            >
              <Face
                person={{ ...me, face, color: draft.face === face ? draft.color : 'bot' }}
                size={64}
              />
            </button>
          ))}
        </div>
      </div>
      <button type="submit" className="button flame large bottom">
        {ru.save}
      </button>
    </form>
  );
}
