import { useEffect, useRef } from 'react';
import { ru } from '../locales/ru.ts';
import { actions, useApp } from '../store.ts';

/** The window of every button that does not work yet. */
export function Notice() {
  const text = useApp((state) => state.notice);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (text) dialog.current?.showModal();
    else dialog.current?.close();
  }, [text]);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="notice-title"
      onClose={actions.closeNotice}
      onClick={(event) => {
        if (event.target === event.currentTarget) actions.closeNotice();
      }}
    >
      <div>
        <h2 id="notice-title">{ru.notYet}</h2>
        <p>{text}</p>
        <button type="button" className="button flame" onClick={actions.closeNotice}>
          {ru.understood}
        </button>
      </div>
    </dialog>
  );
}
