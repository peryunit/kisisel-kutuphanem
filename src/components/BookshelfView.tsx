import { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n/tr';
import { formatShelfLabel } from '../services/storage';
import type { Book, ShelfLocation } from '../types/book';
import { calculateReadingProgress } from '../utils/readingUtils';
import { BookCard } from './BookCard';

interface BookshelfViewProps {
  books: Book[];
  shelves: ShelfLocation[];
  entryCountsByBook: Map<string, number>;
  initialSelectedShelf?: string | null;
  onAddBook: () => void;
  onOpenDetail: (book: Book) => void;
  onEdit: (book: Book) => void;
  onDelete: (book: Book) => void;
}

interface ShelfRow {
  key: string;
  label: string;
  books: Book[];
  isPlaceholder?: boolean;
}

function getSpineDimensions(book: Book): { height: number; width: number } {
  let hash = 0;
  for (let i = 0; i < book.title.length; i += 1) {
    hash = (hash * 31 + book.title.charCodeAt(i)) >>> 0;
  }
  const height = 158 + (hash % 28);
  const pageWeight = book.pageCount ? Math.min(20, Math.floor(book.pageCount / 45)) : hash % 10;
  const width = 40 + pageWeight;
  return { height, width };
}

export function BookshelfView({
  books,
  shelves,
  entryCountsByBook,
  initialSelectedShelf = null,
  onAddBook,
  onOpenDetail,
  onEdit,
  onDelete,
}: BookshelfViewProps) {
  const [hoveredBookId, setHoveredBookId] = useState<string | null>(null);
  const [selectedShelfKey, setSelectedShelfKey] = useState<string | null>(initialSelectedShelf);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedShelfKey(initialSelectedShelf);
  }, [initialSelectedShelf]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHoveredBookId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const shelfRows = useMemo<ShelfRow[]>(() => {
    const rows: ShelfRow[] = [];
    const rowByLabel = new Map<string, ShelfRow>();

    for (const shelf of shelves) {
      const label = formatShelfLabel(shelf);
      if (!rowByLabel.has(label)) {
        const row: ShelfRow = { key: label, label, books: [] };
        rows.push(row);
        rowByLabel.set(label, row);
      }
    }

    const unassignedBooks: Book[] = [];

    for (const book of books) {
      const label = book.shelf?.trim();
      if (!label) {
        unassignedBooks.push(book);
        continue;
      }
      let existingRow = rowByLabel.get(label);
      if (!existingRow) {
        existingRow = { key: label, label, books: [] };
        rows.push(existingRow);
        rowByLabel.set(label, existingRow);
      }
      existingRow.books.push(book);
    }

    if (unassignedBooks.length > 0) {
      const fallbackLabel =
        rows.length === 0 ? tr.bookshelf.defaultShelfName : tr.bookshelf.unassignedShelf;
      rows.push({ key: fallbackLabel, label: fallbackLabel, books: unassignedBooks });
    }

    // Boş açılışta veya az raf varken gerçek bir kitaplık görünümü için en az 2 raf sırası göster
    if (rows.length === 0) {
      rows.push({
        key: tr.bookshelf.defaultShelfName,
        label: tr.bookshelf.defaultShelfName,
        books: [],
      });
    }
    while (rows.length < 3) {
      const index = rows.length + 1;
      rows.push({
        key: `__empty_shelf_${index}`,
        label: `${index}. Raf`,
        books: [],
        isPlaceholder: true,
      });
    }

    return rows;
  }, [books, shelves]);

  const activeSelectedRow = useMemo(
    () => (selectedShelfKey ? shelfRows.find((row) => row.key === selectedShelfKey) ?? null : null),
    [shelfRows, selectedShelfKey]
  );

  const scheduleClosePopover = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setHoveredBookId(null);
    }, 150);
  };

  const openPopover = (bookId: string) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setHoveredBookId(bookId);
  };

  const toggleShelfSelection = (row: ShelfRow) => {
    setSelectedShelfKey((prev) => (prev === row.key ? null : row.key));
  };

  return (
    <div className="bookshelf-wrapper">
      <section className="bookcase-frame" aria-label={tr.bookshelf.ariaLabel}>
        {shelfRows.map((row, rowIndex) => {
          const isSelected = selectedShelfKey === row.key;
          return (
            <div
              key={row.key}
              className={`bookcase-tier ${isSelected ? 'is-shelf-selected' : ''}`}
            >
              <div className="shelf-header-bar">
                <button
                  type="button"
                  className={`shelf-plaque-btn ${isSelected ? 'is-active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => toggleShelfSelection(row)}
                  title={tr.bookshelf.clickShelfHint}
                >
                  <span className="shelf-plaque-name">{row.label}</span>
                  <span className="shelf-plaque-count">
                    {tr.bookshelf.shelfBooksCount(row.books.length)}
                  </span>
                </button>

                {rowIndex === 0 && books.length === 0 && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={onAddBook}>
                    + {tr.home.emptyAction}
                  </button>
                )}
              </div>

              <div
                className="shelf-bay"
                onClick={(event) => {
                  if (event.target === event.currentTarget) {
                    toggleShelfSelection(row);
                  }
                }}
              >
                {row.books.length === 0 ? (
                  <div
                    className="shelf-empty-space"
                    onClick={() => toggleShelfSelection(row)}
                  >
                    {rowIndex === 0 && books.length === 0 ? (
                      <span>{tr.home.emptyDescription}</span>
                    ) : (
                      <span>{row.isPlaceholder ? '' : tr.bookshelf.emptyShelfHint}</span>
                    )}
                  </div>
                ) : (
                  <div className="shelf-books-row">
                    {row.books.map((book) => {
                      const { height, width } = getSpineDimensions(book);
                      const isHovered = hoveredBookId === book.id;
                      const progress = calculateReadingProgress(book);
                      const totalCopies = 1 + (book.copies?.length ?? 0);

                      return (
                        <div
                          key={book.id}
                          className="spine-slot"
                          onMouseEnter={() => openPopover(book.id)}
                          onMouseLeave={scheduleClosePopover}
                        >
                          <button
                            type="button"
                            className={`spine-book ${isHovered ? 'is-hovered' : ''}`}
                            style={{
                              backgroundColor: book.coverTone,
                              height: `${height}px`,
                              width: `${width}px`,
                            }}
                            aria-label={`${book.title} — ${book.author}`}
                            aria-expanded={isHovered}
                            onFocus={() => openPopover(book.id)}
                            onClick={() =>
                              setHoveredBookId((prev) => (prev === book.id ? null : book.id))
                            }
                          >
                            <span className="spine-band-top" aria-hidden="true" />
                            <span className="spine-text-wrap">
                              <span className="spine-title">{book.title}</span>
                              <span className="spine-author">{book.author}</span>
                            </span>
                            {book.readingStatus && (
                              <span
                                className={`spine-status-dot status-${book.readingStatus}`}
                                aria-hidden="true"
                              />
                            )}
                            <span className="spine-band-bottom" aria-hidden="true" />
                          </button>

                          {isHovered && (
                            <div
                              className="book-hover-popup"
                              role="region"
                              aria-label={`${book.title} — ${tr.bookshelf.hoverPopupLabel}`}
                              onMouseEnter={() => openPopover(book.id)}
                              onMouseLeave={scheduleClosePopover}
                            >
                              <div className="popup-header">
                                {book.coverUrl ? (
                                  <img
                                    src={book.coverUrl}
                                    alt={book.title}
                                    className="popup-cover-img"
                                  />
                                ) : (
                                  <div
                                    className="book-monogram popup-monogram"
                                    style={{ backgroundColor: book.coverTone }}
                                    aria-hidden="true"
                                  >
                                    {book.title.trim().charAt(0).toLocaleUpperCase('tr-TR') || 'K'}
                                  </div>
                                )}
                                <div className="popup-title-col">
                                  <div className="book-badges-top">
                                    {book.category && (
                                      <span className="book-category-badge">{book.category}</span>
                                    )}
                                    {book.readingStatus && (
                                      <span
                                        className={`reading-status-badge status-${book.readingStatus}`}
                                      >
                                        {tr.readingStatus[book.readingStatus]}
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="popup-title">{book.title}</h3>
                                  <p className="popup-author">{book.author}</p>
                                  {book.rating && (
                                    <p className="book-rating-line">
                                      {'★'.repeat(book.rating)}
                                      {'☆'.repeat(5 - book.rating)}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <dl className="popup-meta-grid">
                                <div>
                                  <dt>{tr.table.publisher}</dt>
                                  <dd>{book.publisher || tr.bookshelf.noPublisher}</dd>
                                </div>
                                {book.publishYear && (
                                  <div>
                                    <dt>{tr.table.year}</dt>
                                    <dd>{book.publishYear}</dd>
                                  </div>
                                )}
                                {book.pageCount && (
                                  <div>
                                    <dt>{tr.table.pages}</dt>
                                    <dd>{book.pageCount}</dd>
                                  </div>
                                )}
                                {book.edition && (
                                  <div>
                                    <dt>Baskı</dt>
                                    <dd>{book.edition}</dd>
                                  </div>
                                )}
                                {book.isbn && (
                                  <div>
                                    <dt>ISBN</dt>
                                    <dd>{book.isbn}</dd>
                                  </div>
                                )}
                                {book.shelf && (
                                  <div>
                                    <dt>{tr.table.shelf}</dt>
                                    <dd>{book.shelf}</dd>
                                  </div>
                                )}
                                {totalCopies > 1 && (
                                  <div>
                                    <dt>{tr.table.copies}</dt>
                                    <dd>{tr.bookCard.copies(totalCopies)}</dd>
                                  </div>
                                )}
                                {progress !== null && (
                                  <div>
                                    <dt>İlerleme</dt>
                                    <dd>%{progress}</dd>
                                  </div>
                                )}
                              </dl>

                              {book.description && (
                                <p className="popup-description">{book.description}</p>
                              )}

                              <div className="popup-actions">
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => {
                                    setHoveredBookId(null);
                                    onOpenDetail(book);
                                  }}
                                >
                                  {tr.bookCard.readingAction}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => {
                                    setHoveredBookId(null);
                                    onEdit(book);
                                  }}
                                >
                                  {tr.bookCard.editAction}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost-danger btn-sm"
                                  onClick={() => {
                                    setHoveredBookId(null);
                                    onDelete(book);
                                  }}
                                >
                                  {tr.bookCard.deleteAction}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="shelf-wood-ledge" aria-hidden="true" />
            </div>
          );
        })}
      </section>

      {activeSelectedRow && (
        <section
          className="selected-shelf-panel"
          aria-label={tr.bookshelf.selectedShelfTitle(activeSelectedRow.label)}
        >
          <div className="selected-shelf-header">
            <div>
              <h2 className="section-subtitle">
                {tr.bookshelf.selectedShelfTitle(activeSelectedRow.label)}
              </h2>
              <p className="copies-helper">
                {tr.bookshelf.shelfBooksCount(activeSelectedRow.books.length)}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedShelfKey(null)}
            >
              {tr.bookshelf.closeSelectedShelf}
            </button>
          </div>

          {activeSelectedRow.books.length === 0 ? (
            <p className="copies-helper">{tr.bookshelf.emptySelectedShelf}</p>
          ) : (
            <div className="books-grid">
              {activeSelectedRow.books.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  entryCount={entryCountsByBook.get(book.id) ?? 0}
                  onOpenDetail={onOpenDetail}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
