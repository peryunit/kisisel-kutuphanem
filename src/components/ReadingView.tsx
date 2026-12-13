import { useMemo, useState, type FormEvent } from 'react';
import { ENTRY_CATEGORIES, tr } from '../i18n/tr';
import type { Book, ReadingEntry, ReadingEntryKind, ReadingGoal } from '../types/book';
import {
  calculateReadingProgress,
  countCompletedBooksForYear,
  filterReadingEntries,
} from '../utils/readingUtils';

interface ReadingViewProps {
  books: Book[];
  entries: ReadingEntry[];
  goal: ReadingGoal;
  onUpdateGoal: (nextGoal: ReadingGoal) => void;
  onOpenBookDetail: (book: Book) => void;
  onToggleFavoriteEntry: (entryId: string) => void;
  onDeleteEntry: (entryId: string) => void;
}

export function ReadingView({
  books,
  entries,
  goal,
  onUpdateGoal,
  onOpenBookDetail,
  onToggleFavoriteEntry,
  onDeleteEntry,
}: ReadingViewProps) {
  const [goalInput, setGoalInput] = useState(String(goal.targetBooks));
  const [goalSavedNotice, setGoalSavedNotice] = useState(false);

  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<ReadingEntryKind | ''>('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const booksById = useMemo(() => new Map(books.map((book) => [book.id, book])), [books]);

  const activeReadingBooks = useMemo(
    () => books.filter((book) => book.readingStatus === 'reading'),
    [books]
  );

  const completedThisYear = useMemo(
    () => countCompletedBooksForYear(books, goal.year),
    [books, goal.year]
  );

  const goalPercent =
    goal.targetBooks > 0 ? Math.min(100, Math.round((completedThisYear / goal.targetBooks) * 100)) : 0;

  const filteredEntries = useMemo(
    () =>
      filterReadingEntries(entries, booksById, {
        query,
        kind: kindFilter,
        category: categoryFilter,
        onlyFavorites,
      }),
    [entries, booksById, query, kindFilter, categoryFilter, onlyFavorites]
  );

  const handleGoalSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = Number(goalInput.trim());
    if (!Number.isInteger(parsed) || parsed < 1) {
      return;
    }
    onUpdateGoal({ ...goal, targetBooks: parsed });
    setGoalSavedNotice(true);
  };

  return (
    <section aria-label={tr.readingPage.heading}>
      <div className="library-hero">
        <div>
          <h1 className="library-heading">{tr.readingPage.heading}</h1>
          <p className="library-subtitle">{tr.readingPage.subtitle}</p>
        </div>
        <span className="book-count-pill">{entries.length} not / alıntı</span>
      </div>

      <div className="reading-overview-grid">
        <section className="shelf-form-card" aria-label={tr.readingPage.goalTitle(goal.year)}>
          <div className="lookup-header">
            <h2 className="section-subtitle">{tr.readingPage.goalTitle(goal.year)}</h2>
            <span className="book-count-pill">%{goalPercent}</span>
          </div>

          <p className="reading-goal-summary">
            {tr.readingPage.goalProgress(completedThisYear, goal.targetBooks)}
          </p>

          <div className="progress-track progress-track-lg" aria-hidden="true">
            <div className="progress-fill" style={{ width: `${goalPercent}%` }} />
          </div>

          <form className="goal-form" onSubmit={handleGoalSubmit}>
            <label className="form-label" htmlFor="reading-goal-target">
              {tr.readingPage.goalTargetLabel}
            </label>
            <div className="lookup-input-row">
              <input
                id="reading-goal-target"
                type="number"
                min={1}
                className="form-input"
                value={goalInput}
                onChange={(e) => {
                  setGoalInput(e.target.value);
                  setGoalSavedNotice(false);
                }}
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                {tr.readingPage.goalSave}
              </button>
            </div>
            {goalSavedNotice && (
              <p className="success-notice" role="status">
                {tr.readingPage.goalUpdated}
              </p>
            )}
          </form>
        </section>

        <section className="shelf-form-card" aria-label={tr.readingPage.activeReadingTitle}>
          <h2 className="section-subtitle">
            {tr.readingPage.activeReadingTitle} ({activeReadingBooks.length})
          </h2>

          {activeReadingBooks.length === 0 ? (
            <p className="copies-helper">{tr.readingPage.noActiveReading}</p>
          ) : (
            <ul className="active-reading-list">
              {activeReadingBooks.map((book) => {
                const progress = calculateReadingProgress(book);
                return (
                  <li key={book.id} className="active-reading-item">
                    <div className="active-reading-top">
                      <div>
                        <p className="lookup-result-title">{book.title}</p>
                        <p className="lookup-result-meta">{book.author}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenBookDetail(book)}
                      >
                        {tr.readingPage.openBookDetail}
                      </button>
                    </div>
                    {progress !== null && (
                      <div className="active-reading-progress">
                        <div className="progress-meta-row">
                          <span className="copies-helper">
                            {book.currentPage ?? 0} / {book.pageCount} sayfa
                          </span>
                          <span className="copies-helper">%{progress}</span>
                        </div>
                        <div className="progress-track" aria-hidden="true">
                          <div className="progress-fill" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="shelf-form-card" aria-label={tr.readingPage.archiveTitle}>
        <h2 className="section-subtitle">{tr.readingPage.archiveTitle}</h2>

        <div className="toolbar archive-toolbar">
          <input
            type="search"
            className="form-input"
            aria-label={tr.readingPage.archiveTitle}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr.readingPage.searchPlaceholder}
          />

          <div className="toolbar-filters-row">
            <select
              className="form-input toolbar-select"
              aria-label="Tür filtresi"
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as ReadingEntryKind | '')}
            >
              <option value="">{tr.readingPage.kindAll}</option>
              <option value="note">{tr.readingPage.kindNotes}</option>
              <option value="quote">{tr.readingPage.kindQuotes}</option>
            </select>

            <select
              className="form-input toolbar-select"
              aria-label="Kategori filtresi"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">{tr.readingPage.allCategories}</option>
              {ENTRY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={onlyFavorites}
                onChange={(e) => setOnlyFavorites(e.target.checked)}
              />
              <span>{tr.readingPage.onlyFavorites}</span>
            </label>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <p className="copies-helper">{tr.readingPage.emptyArchive}</p>
        ) : (
          <ul className="entries-list">
            {filteredEntries.map((entry) => {
              const parentBook = booksById.get(entry.bookId);
              return (
                <li key={entry.id} className="entry-card">
                  <div className="entry-card-top">
                    <div className="entry-badges">
                      <span
                        className={`entry-kind-badge ${
                          entry.kind === 'quote' ? 'is-quote' : 'is-note'
                        }`}
                      >
                        {entry.kind === 'quote'
                          ? tr.readingPage.quoteBadge
                          : tr.readingPage.noteBadge}
                      </span>
                      {parentBook && (
                        <button
                          type="button"
                          className="entry-book-link"
                          onClick={() => onOpenBookDetail(parentBook)}
                        >
                          {parentBook.title}
                        </button>
                      )}
                      {entry.category && <span className="book-meta-pill">{entry.category}</span>}
                      {entry.pageNumber && (
                        <span className="book-meta-pill">
                          {tr.readingPage.pageBadge(entry.pageNumber)}
                        </span>
                      )}
                    </div>

                    <div className="entry-card-actions">
                      <button
                        type="button"
                        className={`star-btn star-btn-sm ${entry.isFavorite ? 'is-filled' : ''}`}
                        aria-label={tr.bookDetail.favoriteToggleAria}
                        aria-pressed={entry.isFavorite}
                        onClick={() => onToggleFavoriteEntry(entry.id)}
                      >
                        ★
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost-danger btn-sm"
                        aria-label={tr.bookDetail.deleteEntryAria}
                        onClick={() => onDeleteEntry(entry.id)}
                      >
                        {tr.bookCard.deleteAction}
                      </button>
                    </div>
                  </div>

                  <p className={entry.kind === 'quote' ? 'entry-quote-text' : 'entry-note-text'}>
                    {entry.kind === 'quote' ? `“${entry.content}”` : entry.content}
                  </p>

                  {entry.thought && <p className="entry-thought-text">{entry.thought}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
