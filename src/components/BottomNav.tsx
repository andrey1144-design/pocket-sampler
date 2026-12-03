export type Tab = 'pads' | 'samples';

interface Props {
  tab: Tab;
  onChange: (tab: Tab) => void;
}

export default function BottomNav({ tab, onChange }: Props) {
  return (
    <nav className="bottom-nav">
      <button
        type="button"
        className={tab === 'pads' ? 'nav-btn current' : 'nav-btn'}
        onClick={() => onChange('pads')}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <g fill="currentColor">
            <rect x="3" y="3" width="8" height="8" rx="2" />
            <rect x="13" y="3" width="8" height="8" rx="2" />
            <rect x="3" y="13" width="8" height="8" rx="2" />
            <rect x="13" y="13" width="8" height="8" rx="2" />
          </g>
        </svg>
        <span>Pads</span>
      </button>
      <button
        type="button"
        className={tab === 'samples' ? 'nav-btn current' : 'nav-btn'}
        onClick={() => onChange('samples')}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <g fill="currentColor">
            <rect x="3" y="9" width="2.5" height="6" rx="1.2" />
            <rect x="7.5" y="5" width="2.5" height="14" rx="1.2" />
            <rect x="12" y="8" width="2.5" height="8" rx="1.2" />
            <rect x="16.5" y="3" width="2.5" height="18" rx="1.2" />
          </g>
        </svg>
        <span>Samples</span>
      </button>
    </nav>
  );
}
