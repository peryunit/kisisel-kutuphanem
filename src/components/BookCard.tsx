import { useEffect, useState } from 'react';
import { tr } from '../i18n/tr';
import type { Book } from '../types/book';
import { calculateReadingProgress } from '../utils/readingUtils';

interface BookCardProps {
  book: Book;
  entryCount: number;
  layout?: 'grid' | 'list';
  onOpenDetail: (book: Book) => void;
  onEdit: (book: Book) => void;
  onDelete: (book: Book) => void;
}

export function BookCard({
  book,
  entryCount,
  layout = 'grid',
  onOpenDetail,
  onEdit,
  onDelete,
}: BookCardProps) {
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    setCoverFailed(false);
  }, [book.coverUrl]);

  const monogram = book.title.trim().charAt(0).toLocaleUpperCase('tr-TR') || 'K';
  const totalCopies = 1 + (book.copies?.length ?? 0);
  const showCoverImage = Boolean(book.coverUrl) && !coverFailed;
  const progress = calculateReadingProgress(book);

  return (
    <article className={`book-card ${layout === 'list' ? 'book-card-list' : ''}`}>
      <div className="book-spine" style={{ backgroundColor: book.coverTone }} aria-hidden="true" />
      <div className="book-card-body">
        <div className="book-card-top">
          {showCoverImage ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              className="book-cover-img"
              onError={() => setCoverFailed(true)}
            />
          ) : (
            <div className="book-monogram" style={{ backgroundColor: book.coverTone }} aria-hidden="true">
              {monogram}
            </div>
          )}

          <div className="book-heading-group">
            <div className="book-badges-top">
              {book.category && <span className="book-category-badge">{book.category}</span>}
              {book.readingStatus && (
                <span className={`reading-status-badge status-${book.readingStatus}`}>
                  {tr.readingStatus[book.readingStatus]}
                </span>
              )}
            </div>
            <h2 className="book-title">{book.title}</h2>
            <p className="book-author">{book.author}</p>
            {book.rating && (
              <p className="book-rating-line" aria-label={tr.bookCard.ratingLabel(book.rating)}>
                {'★'.repeat(book.rating)}
                {'☆'.repeat(5 - book.rating)}
              </p>
            )}
          </div>
        </div>

        {progress !== null && book.readingStatus === 'reading' && (
          <div className="card-progress-wrap">
            <div className="progress-meta-row">
              <span className="copies-helper">
                {book.pageCount
                  ? tr.bookCard.progressLabel(book.currentPage ?? 0, book.pageCount, progress)
                  : tr.bookCard.currentPageLabel(book.currentPage ?? 0)}
              </span>
            </div>
            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {book.description && <p className="book-description">{book.description}</p>}

        {book.tags && book.tags.length > 0 && (
          <div className="book-tags-row">
            {book.tags.map((tag) => (
              <span key={tag} className="book-tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="book-card-footer">
          <div className="book-meta-list">
            {book.publisher && <span className="book-meta-pill">{book.publisher}</span>}
            {book.edition && <span className="book-meta-pill">{book.edition}</span>}
            {book.publishYear && <span className="book-meta-pill">{book.publishYear}</span>}
            {book.pageCount && (
              <span className="book-meta-pill">{tr.bookCard.pages(book.pageCount)}</span>
            )}
            {book.shelf && (
              <span className="book-meta-pill">
                {tr.bookCard.shelfPrefix} {book.shelf}
              </span>
            )}
            {totalCopies > 1 && (
              <span className="book-meta-pill">{tr.bookCard.copies(totalCopies)}</span>
            )}
            {entryCount > 0 && <span className="book-meta-pill">{entryCount} not/alıntı</span>}
            {book.isbn && (
              <span className="book-meta-pill">
                {tr.bookCard.isbnPrefix} {book.isbn}
              </span>
            )}
          </div>

          <div className="book-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label={tr.bookCard.readingAria(book.title)}
              onClick={() => onOpenDetail(book)}
            >
              {tr.bookCard.readingAction}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label={tr.bookCard.editAria(book.title)}
              onClick={() => onEdit(book)}
            >
              {tr.bookCard.editAction}
            </button>
            <button
              type="button"
              className="btn btn-ghost-danger btn-sm"
              aria-label={tr.bookCard.deleteAria(book.title)}
              onClick={() => onDelete(book)}
            >
              {tr.bookCard.deleteAction}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
