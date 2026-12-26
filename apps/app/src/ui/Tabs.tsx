import { ru } from '../locales/ru.ts';
import { actions, meOf, useApp, type Tab } from '../store.ts';
import { Face } from './faces.tsx';

export function Tabs({ current }: { current: Tab }) {
  const profile = useApp((state) => state.profile);
  const open = useApp((state) => state.companies.some(({ waiting }) => waiting.length > 0));
  const picture = {
    games: (
      <svg aria-hidden="true" viewBox="0 0 28 28" className="tab-icon">
        <rect x="4" y="6" width="12" height="17" rx="3" transform="rotate(-10 10 14)" />
        <rect
          className="tab-front"
          x="12"
          y="5"
          width="12"
          height="17"
          rx="3"
          transform="rotate(9 18 14)"
        />
      </svg>
    ),
    companies: (
      <>
        <svg aria-hidden="true" viewBox="0 0 28 28" className="tab-icon">
          <circle cx="10.5" cy="9.5" r="4.5" />
          <path d="M2.5 23c0-5 3.5-7.5 8-7.5s8 2.5 8 7.5z" />
          <path
            d="M18.5 5.5a4.5 4.5 0 0 1 0 8M22 16.5c2.3 1.2 3.5 3.3 3.5 6.5"
            style={{ fill: 'none' }}
          />
        </svg>
        {open && <span className="tab-dot" />}
      </>
    ),
    profile: (
      <span className="tab-face">
        <Face person={meOf(profile)} size={28} />
      </span>
    ),
  };
  return (
    <nav aria-label={ru.tabsName} className="tabs">
      {(['games', 'companies', 'profile'] as const).map((tab) => (
        <button
          key={tab}
          type="button"
          aria-current={current === tab ? 'page' : undefined}
          onClick={() => actions.tab(tab)}
        >
          {picture[tab]}
          <span>{ru.tabs[tab]}</span>
        </button>
      ))}
    </nav>
  );
}
