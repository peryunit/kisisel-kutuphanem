import { useEffect, useState, type FormEvent } from 'react';
import { ENTRY_CATEGORIES, tr } from '../i18n/tr';
import type {
  Book,
  BookReadingUpdate,
  ReadingEntry,
  ReadingEntryInput,
  ReadingEntryKind,
  ReadingStatus,
} from '../types/book';
import { calculateReadingProgress } from '../utils/readingUtils';

interface BookDetailModalProps {
  book: Book | null;
  entries: ReadingEntry[];
  onClose: () => void;
  onSaveReading: (bookId: string, update: BookReadingUpdate) => void;
  onAddEntry: (input: ReadingEntryInput) => void;
  onToggleFavoriteEntry: (entryId: string) => void;
  onDeleteEntry: (entryId: string) => void;
}

const STATUS_OPTIONS: ReadingStatus[] = ['to-read', 'reading', 'completed', 'abandoned'];

export function BookDetailModal({
  book,
  entries,
  onClose,
  onSaveReading,
  onAddEntry,
  onToggleFavoriteEntry,
  onDeleteEntry,
}: BookDetailModalProps) {
  const [readingStatus, setReadingStatus] = useState<ReadingStatus | ''>('');
  const [currentPage, setCurrentPage] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [rating, setRating] = useState<number>(0);
  const [review, setReview] = useState('');
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [trackingNotice, setTrackingNotice] = useState<string | null>(null);

  const [entryKind, setEntryKind] = useState<ReadingEntryKind>('note');
  const [entryCategory, setEntryCategory] = useState<string>(ENTRY_CATEGORIES[0]);
  const [entryPage, setEntryPage] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [entryThought, setEntryThought] = useState('');
  const [entryFavorite, setEntryFavorite] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);

  useEffect(() => {
    if (!book) return;

    setReadingStatus(book.readingStatus ?? '');
    setCurrentPage(book.currentPage !== undefined ? String(book.currentPage) : '');
    setStartDate(book.startDate ?? '');
    setEndDate(book.endDate ?? '');
    setRating(book.rating ?? 0);
    setReview(book.review ?? '');
    setTrackingError(null);
    setTrackingNotice(null);

    setEntryContent('');
    setEntryThought('');
    setEntryPage('');
    setEntryFavorite(false);
    setEntryError(null);
    // Sync form state only when opening a different book so saving tracking keeps the confirmation notice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id]);

  useEffect(() => {
    if (!book) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [book, onClose]);

  if (!book) {
    return null;
  }

  const parsedCurrentPage = currentPage.trim() ? Number(currentPage.trim()) : undefined;
  const previewProgress = calculateReadingProgress({
    readingStatus: readingStatus || undefined,
    currentPage: Number.isFinite(parsedCurrentPage) ? parsedCurrentPage : undefined,
    pageCount: book.pageCount,
  });

  const handleStatusChange = (nextStatus: ReadingStatus | '') => {
    setReadingStatus(nextStatus);
    if (nextStatus === 'completed' && book.pageCount && !currentPage.trim()) {
      setCurrentPage(String(book.pageCount));
    }
    setTrackingNotice(null);
  };

  const handleSaveTracking = (event: FormEvent) => {
    event.preventDefault();
    setTrackingError(null);
    setTrackingNotice(null);

    let nextPage: number | undefined;
    if (currentPage.trim()) {
      const parsed = Number(currentPage.trim());
      if (!Number.isInteger(parsed) || parsed < 0) {
        setTrackingError(tr.bookDetail.invalidCurrentPage);
        return;
      }
      nextPage = parsed;
    }

    onSaveReading(book.id, {
      readingStatus: readingStatus || undefined,
      currentPage: nextPage,
      startDate,
      endDate,
      rating: rating > 0 ? rating : undefined,
      review,
    });
    setTrackingNotice(tr.bookDetail.savedNotice);
  };

  const handleAddEntry = (event: FormEvent) => {
    event.preventDefault();
    if (!entryContent.trim()) {
      setEntryError(tr.bookDetail.entryRequired);
      return;
    }

    const parsedPage = entryPage.trim() ? Number(entryPage.trim()) : undefined;
    onAddEntry({
      bookId: book.id,
      kind: entryKind,
      content: entryContent,
      pageNumber:
        parsedPage !== undefined && Number.isInteger(parsedPage) && parsedPage > 0
          ? parsedPage
          : undefined,
      category: entryCategory,
      thought: entryThought,
      isFavorite: entryFavorite,
    });

    setEntryContent('');
    setEntryThought('');
    setEntryPage('');
    setEntryFavorite(false);
    setEntryError(null);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-panel modal-panel-wide">
        <div className="modal-header">
          <div>
            <h2 id="book-detail-title" className="modal-title">
              {book.title}
            </h2>
            <p className="detail-subtitle">
              {book.author}
              {book.pageCount ? ` · ${tr.bookCard.pages(book.pageCount)}` : ''}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={onClose}
            aria-label={tr.bookForm.closeLabel}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form className="detail-section" onSubmit={handleSaveTracking} noValidate>
          <h3 className="section-subtitle">{tr.bookDetail.trackingTitle}</h3>

          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="detail-status">
                {tr.bookDetail.statusLabel}
              </label>
              <select
                id="detail-status"
                className="form-input"
                value={readingStatus}
                onChange={(e) => handleStatusChange(e.target.value as ReadingStatus | '')}
              >
                <option value="">{tr.readingStatus.unset}</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {tr.readingStatus[status]}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="detail-current-page">
                {tr.bookDetail.currentPageLabel}
                {book.pageCount ? ` ( / ${book.pageCount})` : ''}
              </label>
              <input
                id="detail-current-page"
                type="number"
                min={0}
                className="form-input"
                value={currentPage}
                onChange={(e) => {
                  setCurrentPage(e.target.value);
                  setTrackingNotice(null);
                }}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="detail-start-date">
                {tr.bookDetail.startDateLabel}
              </label>
              <input
                id="detail-start-date"
                type="date"
                className="form-input"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setTrackingNotice(null);
                }}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="detail-end-date">
                {tr.bookDetail.endDateLabel}
              </label>
              <input
                id="detail-end-date"
                type="date"
                className="form-input"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setTrackingNotice(null);
                }}
              />
            </div>

            {previewProgress !== null && (
              <div className="form-field form-field-full">
                <div className="progress-meta-row">
                  <span className="copies-helper">İlerleme</span>
                  <span className="copies-helper">%{previewProgress}</span>
                </div>
                <div className="progress-track" aria-hidden="true">
                  <div className="progress-fill" style={{ width: `${previewProgress}%` }} />
                </div>
              </div>
            )}

            <div className="form-field form-field-full">
              <span className="form-label">{tr.bookDetail.ratingLabel}</span>
              <div className="rating-row">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`star-btn ${star <= rating ? 'is-filled' : ''}`}
                    aria-label={`${star} yıldız`}
                    aria-pressed={star === rating}
                    onClick={() => {
                      setRating(star);
                      setTrackingNotice(null);
                    }}
                  >
                    ★
                  </button>
                ))}
                {rating > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setRating(0);
                      setTrackingNotice(null);
                    }}
                  >
                    {tr.bookDetail.clearRating}
                  </button>
                )}
              </div>
            </div>

            <div className="form-field form-field-full">
              <label className="form-label" htmlFor="detail-review">
                {tr.bookDetail.reviewLabel}
              </label>
              <textarea
                id="detail-review"
                rows={2}
                className="form-input form-textarea"
                value={review}
                onChange={(e) => {
                  setReview(e.target.value);
                  setTrackingNotice(null);
                }}
                placeholder={tr.bookDetail.reviewPlaceholder}
              />
            </div>
          </div>

          {trackingError && (
            <p className="form-error" role="alert">
              {trackingError}
            </p>
          )}
          {trackingNotice && (
            <p className="success-notice" role="status">
              {trackingNotice}
            </p>
          )}

          <div className="detail-save-row">
            <button type="submit" className="btn btn-primary btn-sm">
              {tr.bookDetail.saveTracking}
            </button>
          </div>
        </form>

        <section className="detail-section" aria-label={tr.bookDetail.entriesTitle}>
          <div className="lookup-header">
            <h3 className="section-subtitle">{tr.bookDetail.entriesTitle}</h3>
            <div className="view-switcher">
              <button
                type="button"
                className={`view-switch-btn ${entryKind === 'note' ? 'is-active' : ''}`}
                onClick={() => setEntryKind('note')}
              >
                {tr.bookDetail.noteTab}
              </button>
              <button
                type="button"
                className={`view-switch-btn ${entryKind === 'quote' ? 'is-active' : ''}`}
                onClick={() => setEntryKind('quote')}
              >
                {tr.bookDetail.quoteTab}
              </button>
            </div>
          </div>

          <form onSubmit={handleAddEntry} noValidate>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="entry-category">
                  {tr.bookDetail.entryCategoryLabel}
                </label>
                <select
                  id="entry-category"
                  className="form-input"
                  value={entryCategory}
                  onChange={(e) => setEntryCategory(e.target.value)}
                >
                  {ENTRY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="entry-page">
                  {tr.bookDetail.entryPageLabel}
                </label>
                <input
                  id="entry-page"
                  type="number"
                  min={1}
                  className="form-input"
                  value={entryPage}
                  onChange={(e) => setEntryPage(e.target.value)}
                  placeholder={tr.bookDetail.entryPagePlaceholder}
                />
              </div>

              <div className="form-field form-field-full">
                <label className="form-label" htmlFor="entry-content">
                  {entryKind === 'quote'
                    ? tr.bookDetail.quoteContentLabel
                    : tr.bookDetail.noteContentLabel}
                </label>
                <textarea
                  id="entry-content"
                  rows={2}
                  className="form-input form-textarea"
                  value={entryContent}
                  onChange={(e) => setEntryContent(e.target.value)}
                  placeholder={
                    entryKind === 'quote'
                      ? tr.bookDetail.quoteContentPlaceholder
                      : tr.bookDetail.noteContentPlaceholder
                  }
                />
              </div>

              <div className="form-field form-field-full">
                <label className="form-label" htmlFor="entry-thought">
                  {tr.bookDetail.thoughtLabel}
                </label>
                <input
                  id="entry-thought"
                  type="text"
                  className="form-input"
                  value={entryThought}
                  onChange={(e) => setEntryThought(e.target.value)}
                  placeholder={tr.bookDetail.thoughtPlaceholder}
                />
              </div>
            </div>

            <div className="entry-form-footer">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={entryFavorite}
                  onChange={(e) => setEntryFavorite(e.target.checked)}
                />
                <span>{tr.bookDetail.favoriteCheckLabel}</span>
              </label>

              <button type="submit" className="btn btn-secondary btn-sm">
                {tr.bookDetail.addEntryButton}
              </button>
            </div>

            {entryError && (
              <p className="form-error" role="alert">
                {entryError}
              </p>
            )}
          </form>

          {entries.length === 0 ? (
            <p className="copies-helper empty-entries-text">{tr.bookDetail.emptyEntries}</p>
          ) : (
            <ul className="entries-list">
              {entries.map((entry) => (
                <li key={entry.id} className="entry-card">
                  <div className="entry-card-top">
                    <div className="entry-badges">
                      <span
                        className={`entry-kind-badge ${
                          entry.kind === 'quote' ? 'is-quote' : 'is-note'
                        }`}
                      >
                        {entry.kind === 'quote' ? tr.readingPage.quoteBadge : tr.readingPage.noteBadge}
                      </span>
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
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
