import { useEffect, useRef } from 'react';
import { ru } from '../locales/ru.ts';
import { actions } from '../store.ts';

export function LeaveDialog({ open, onStay }: { open: boolean; onStay: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="leave-title"
      onCancel={(event) => {
        event.preventDefault();
        onStay();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onStay();
      }}
    >
      <div>
        <h2 id="leave-title">{ru.leaveQuestion}</h2>
        <p>{ru.leaveAbout}</p>
        <button type="button" className="button flame" onClick={onStay}>
          {ru.stay}
        </button>
        <button type="button" className="button control" onClick={() => actions.tab('games')}>
          {ru.leave}
        </button>
      </div>
    </dialog>
  );
}
