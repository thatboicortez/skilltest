import { useState } from 'react';
import { ru } from '../locales/ru.ts';
import { actions, useApp } from '../store.ts';
import { FiveInFirstBout, ModeChoice, PlayersChoice, Switch } from '../ui/TableOptions.tsx';
import { TopBar } from '../ui/TopBar.tsx';

export function NewTable() {
  const [name, setName] = useState('');
  const fillWithBots = useApp((state) => state.fillWithBots);
  return (
    <form
      className="screen setup"
      onSubmit={(event) => {
        event.preventDefault();
        actions.createTable(name);
      }}
    >
      <TopBar title={ru.newTable} />
      <div className="setup-body">
        <label className="labelled">
          <span>{ru.tableName}</span>
          <input
            className="field"
            value={name}
            placeholder={ru.tableNameDefault}
            maxLength={22}
            autoComplete="off"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <ModeChoice />
        <PlayersChoice />
        <div className="switches">
          <Switch
            label={ru.fillWithBots}
            about={ru.fillWithBotsAbout}
            on={fillWithBots}
            onChange={actions.fillWithBots}
          />
          <FiveInFirstBout />
        </div>
      </div>
      <button type="submit" className="button flame large">
        {ru.createTable}
      </button>
    </form>
  );
}
