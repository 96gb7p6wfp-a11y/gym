import { useSyncExternalStore, type ReactNode } from 'react';
import { Check, ChevronRight, Dumbbell, Volleyball, WifiOff, Wind } from 'lucide-react';
import { TabsList, TabsTrigger } from './ui.jsx';

type HeaderProps = { eyebrow?: string; title: string; subtitle?: ReactNode; action?: ReactNode; back?: ReactNode };

function subscribeNetwork(change: () => void) {
  window.addEventListener('online', change);
  window.addEventListener('offline', change);
  return () => {
    window.removeEventListener('online', change);
    window.removeEventListener('offline', change);
  };
}

/** A connectivity hint only. Successful writes are reported by the session. */
export function OfflineStatus() {
  const online = useSyncExternalStore(subscribeNetwork, () => navigator.onLine);
  return online ? null : <span className="offline-label" role="status"><WifiOff size={15} aria-hidden="true" />Offline</span>;
}

export function StepTrack({ steps, current }: { steps: number; current: number }) {
  return <div className="step-track" aria-hidden="true">
    {Array.from({ length: steps }, (_, index) => <span key={index} data-reached={index < current} />)}
  </div>;
}

function Wordmark() {
  return <span className="setline-wordmark">
    <svg viewBox="0 0 24 20" aria-hidden="true" className="setline-sign">
      <path d="M0 19 3 11H8L5 19ZM7 19 12 6H17L12 19ZM14 19 21 1H24L19 19Z" />
    </svg>
    Setline
  </span>;
}

/** Lane markings stay outside the reading edge. No metric is encoded here. */
export function SessionLines() {
  return <svg className="session-lines" viewBox="0 0 170 190" fill="none" aria-hidden="true">
    {[0, 12, 24, 36, 48, 60, 72].map(offset => <path key={offset}
      transform={'translate(' + offset + ' 0)'} d="M92 -18 31 88Q-21 183 127 183H180" />)}
  </svg>;
}

export function SessionMarker({ kind, complete = false }: { kind?: string; complete?: boolean }) {
  const Icon = complete ? Check : kind === 'sport' ? Volleyball : kind === 'recovery' ? Wind : Dumbbell;
  return <Icon size={18} aria-hidden="true" className="session-marker" />;
}

export function PageHeader({ eyebrow, title, subtitle, action, back }: HeaderProps) {
  return <header className={back ? 'page-header native-page-header' : 'page-header native-page-header page-header--root'}>
    <div className="page-masthead">{back ?? <Wordmark />}{back ? <Wordmark /> : action && <div className="page-header-action">{action}</div>}</div>
    <div className="page-heading">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      <OfflineStatus />
      {subtitle && <p className="page-subtitle">{subtitle}</p>}
    </div>
  </header>;
}

export function Surface({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`surface ${className}`}>{children}</section>;
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return <div className="section-header"><h2>{title}</h2>{action}</div>;
}

export function MetricRow({ items }: { items: { label: string; value: ReactNode; detail?: ReactNode }[] }) {
  return <dl className="metric-row">
    {items.map(item => <div className="metric-row-item" key={item.label}>
      <dt>{item.label}</dt><dd>{item.value}</dd>
      {item.detail && <span className="metric-detail">{item.detail}</span>}
    </div>)}
  </dl>;
}

export function SegmentedControl({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return <div className="segmented-control" role="group" aria-label={label}>
    {options.map(option => <button
      key={option.value}
      type="button"
      aria-pressed={option.value === value}
      className={option.value === value ? 'selected' : ''}
      onClick={() => onChange(option.value)}
    >{option.label}</button>)}
  </div>;
}

export function MenuRow({ title, subtitle, icon, onClick, trailing, current }: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  onClick: () => void;
  trailing?: ReactNode;
  current?: boolean;
}) {
  return <button aria-label={title} aria-current={current ? 'page' : undefined} className="menu-row" type="button" onClick={onClick}>
    {icon && <span className="menu-row-icon" aria-hidden="true">{icon}</span>}
    <span className="menu-row-copy"><strong>{title}</strong>{subtitle && <span>{subtitle}</span>}</span>
    <span className="menu-row-trailing">{trailing ?? <ChevronRight aria-hidden="true" size={18} />}</span>
  </button>;
}

export function BottomNavigation({ items, onSelect }: { onSelect?: (value: string) => void; items: { value: string; label: string; icon: ReactNode }[] }) {
  return <TabsList className="app-nav native-tabbar" aria-label="Main navigation"><span className="adaptive-nav-brand" aria-hidden="true">Setline<span>.</span></span><div className="app-nav-inner">{items.map(item => <TabsTrigger className="app-nav-item" value={item.value} key={item.value} onClick={() => onSelect?.(item.value)}><span className="app-nav-icon" aria-hidden="true">{item.icon}</span><span className="app-nav-label">{item.label}</span></TabsTrigger>)}</div></TabsList>;
}
