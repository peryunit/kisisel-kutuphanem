import { useState, type FormEvent } from 'react';
import { tr } from '../i18n/tr';
import { formatShelfLabel } from '../services/storage';
import type { Book, ShelfLocation, ShelfLocationInput } from '../types/book';

interface ShelvesViewProps {
  shelves: ShelfLocation[];
  books: Book[];
  onAddShelf: (input: ShelfLocationInput) => void;
  onDeleteShelf: (shelfId: string) => void;
  onSelectShelfFilter: (shelfLabel: string) => void;
}

export function ShelvesView({
  shelves,
  books,
  onAddShelf,
  onDeleteShelf,
  onSelectShelfFilter,
}: ShelvesViewProps) {
  const [room, setRoom] = useState('');
  const [bookcase, setBookcase] = useState('');
  const [shelfName, setShelfName] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const countBooksOnShelf = (shelf: ShelfLocation): number => {
    const label = formatShelfLabel(shelf);
    return books.filter(
      (book) =>
        book.shelfId === shelf.id ||
        book.shelf === label ||
        book.copies?.some((copy) => copy.shelfId === shelf.id || copy.shelfLabel === label)
    ).length;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!room.trim() || !bookcase.trim() || !shelfName.trim()) {
      setError(tr.shelvesPage.validationRequired);
      return;
    }

    onAddShelf({ room, bookcase, shelfName, note });
    setRoom('');
    setBookcase('');
    setShelfName('');
    setNote('');
    setError(null);
  };

  return (
    <section aria-label={tr.shelvesPage.heading}>
      <div className="library-hero">
        <div>
          <h1 className="library-heading">{tr.shelvesPage.heading}</h1>
          <p className="library-subtitle">{tr.shelvesPage.subtitle}</p>
        </div>
        <span className="book-count-pill">{shelves.length} raf</span>
      </div>

      <form className="shelf-form-card" onSubmit={handleSubmit} noValidate>
        <h2 className="section-subtitle">{tr.shelvesPage.formTitle}</h2>
        <div className="shelf-form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="shelf-room">
              {tr.shelvesPage.roomLabel} *
            </label>
            <input
              id="shelf-room"
              className="form-input"
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder={tr.shelvesPage.roomPlaceholder}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="shelf-bookcase">
              {tr.shelvesPage.bookcaseLabel} *
            </label>
            <input
              id="shelf-bookcase"
              className="form-input"
              type="text"
              value={bookcase}
              onChange={(e) => setBookcase(e.target.value)}
              placeholder={tr.shelvesPage.bookcasePlaceholder}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="shelf-name">
              {tr.shelvesPage.shelfNameLabel} *
            </label>
            <input
              id="shelf-name"
              className="form-input"
              type="text"
              value={shelfName}
              onChange={(e) => setShelfName(e.target.value)}
              placeholder={tr.shelvesPage.shelfNamePlaceholder}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="shelf-note">
              {tr.shelvesPage.noteLabel}
            </label>
            <input
              id="shelf-note"
              className="form-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={tr.shelvesPage.notePlaceholder}
            />
          </div>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="shelf-form-actions">
          <button type="submit" className="btn btn-primary">
            {tr.shelvesPage.addButton}
          </button>
        </div>
      </form>

      {shelves.length === 0 ? (
        <section className="empty-state">
          <h2 className="empty-title">{tr.shelvesPage.emptyTitle}</h2>
          <p className="empty-description">{tr.shelvesPage.emptyDescription}</p>
        </section>
      ) : (
        <div className="shelves-grid">
          {shelves.map((shelf) => {
            const label = formatShelfLabel(shelf);
            const count = countBooksOnShelf(shelf);
            return (
              <article key={shelf.id} className="shelf-card">
                <div className="shelf-card-top">
                  <div>
                    <span className="shelf-room-badge">{shelf.room}</span>
                    <h3 className="shelf-card-title">{shelf.bookcase}</h3>
                    <p className="shelf-card-name">{shelf.shelfName}</p>
                  </div>
                  <span className="book-count-pill">{tr.shelvesPage.booksOnShelf(count)}</span>
                </div>

                {shelf.note && <p className="shelf-card-note">{shelf.note}</p>}

                <div className="shelf-card-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onSelectShelfFilter(label)}
                  >
                    {tr.shelvesPage.viewBooksInShelf}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost-danger btn-sm"
                    onClick={() => onDeleteShelf(shelf.id)}
                  >
                    {tr.shelvesPage.deleteShelf}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
