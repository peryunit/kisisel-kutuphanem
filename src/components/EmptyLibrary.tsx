import { tr } from '../i18n/tr';

interface EmptyLibraryProps {
  onAddBook: () => void;
}

export function EmptyLibrary({ onAddBook }: EmptyLibraryProps) {
  return (
    <section className="empty-state" aria-label={tr.home.emptyTitle}>
      <div className="empty-icon" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M12 7v6M9 10h6" />
        </svg>
      </div>
      <h2 className="empty-title">{tr.home.emptyTitle}</h2>
      <p className="empty-description">{tr.home.emptyDescription}</p>
      <button type="button" className="btn btn-primary" onClick={onAddBook}>
        {tr.home.emptyAction}
      </button>
    </section>
  );
}
