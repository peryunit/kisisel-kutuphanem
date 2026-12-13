import { tr } from '../i18n/tr';
import type { AppTab, ThemeMode } from '../types/book';

interface HeaderProps {
  activeTab: AppTab;
  theme: ThemeMode;
  totalBooks: number;
  totalEntries: number;
  totalShelves: number;
  cloudUserEmail: string | null;
  onSelectTab: (tab: AppTab) => void;
  onOpenAccount: () => void;
  onToggleTheme: () => void;
  onOpenAddBook: () => void;
}

export function Header({
  activeTab,
  theme,
  totalBooks,
  totalEntries,
  totalShelves,
  cloudUserEmail,
  onSelectTab,
  onOpenAccount,
  onToggleTheme,
  onOpenAddBook,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
            </svg>
          </div>
          <div>
            <p className="brand-title">{tr.appName}</p>
            <p className="brand-tagline">{tr.appTagline}</p>
          </div>
        </div>

        <nav className="header-actions" aria-label={tr.nav.ariaLabel}>
          <div className="header-tabs">
            <button
              type="button"
              className={`nav-pill ${activeTab === 'library' ? 'nav-pill-active' : ''}`}
              aria-current={activeTab === 'library' ? 'page' : undefined}
              onClick={() => onSelectTab('library')}
            >
              {tr.nav.library} ({totalBooks})
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'reading' ? 'nav-pill-active' : ''}`}
              aria-current={activeTab === 'reading' ? 'page' : undefined}
              onClick={() => onSelectTab('reading')}
            >
              {tr.nav.reading} ({totalEntries})
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'shelves' ? 'nav-pill-active' : ''}`}
              aria-current={activeTab === 'shelves' ? 'page' : undefined}
              onClick={() => onSelectTab('shelves')}
            >
              {tr.nav.shelves} ({totalShelves})
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenAccount}
            title={cloudUserEmail ?? tr.nav.accountLocal}
          >
            <span>{cloudUserEmail ? tr.nav.accountCloud : tr.nav.accountLocal}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? tr.nav.toggleThemeDark : tr.nav.toggleThemeLight}
            title={theme === 'light' ? tr.nav.toggleThemeDark : tr.nav.toggleThemeLight}
          >
            {theme === 'light' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            )}
          </button>

          <button type="button" className="btn btn-primary" onClick={onOpenAddBook}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>{tr.nav.addBook}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
