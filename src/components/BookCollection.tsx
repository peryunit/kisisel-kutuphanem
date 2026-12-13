import { tr } from '../i18n/tr';
import type { Book, LibraryViewMode } from '../types/book';
import { BookCard } from './BookCard';

interface BookCollectionProps {
  books: Book[];
  entryCountsByBook: Map<string, number>;
  viewMode: LibraryViewMode;
  onOpenDetail: (book: Book) => void;
  onEdit: (book: Book) => void;
  onDelete: (book: Book) => void;
}

export function BookCollection({
  books,
  entryCountsByBook,
  viewMode,
  onOpenDetail,
  onEdit,
  onDelete,
}: BookCollectionProps) {
  if (viewMode === 'table') {
    return (
      <div className="table-wrapper">
        <table className="books-table" aria-label={tr.home.heading}>
          <thead>
            <tr>
              <th>{tr.table.title}</th>
              <th>{tr.table.author}</th>
              <th>{tr.table.status}</th>
              <th>{tr.table.category}</th>
              <th>{tr.table.publisher}</th>
              <th>{tr.table.year}</th>
              <th>{tr.table.pages}</th>
              <th>{tr.table.shelf}</th>
              <th>{tr.table.copies}</th>
              <th className="table-actions-col">{tr.table.actions}</th>
            </tr>
          </thead>
          <tbody>
            {books.map((book) => {
              const totalCopies = 1 + (book.copies?.length ?? 0);
              return (
                <tr key={book.id}>
                  <td className="table-title-cell">
                    <span
                      className="table-color-dot"
                      style={{ backgroundColor: book.coverTone }}
                      aria-hidden="true"
                    />
                    <span>{book.title}</span>
                  </td>
                  <td>{book.author}</td>
                  <td>
                    {book.readingStatus ? tr.readingStatus[book.readingStatus] : '—'}
                  </td>
                  <td>{book.category || '—'}</td>
                  <td>{book.publisher || '—'}</td>
                  <td>{book.publishYear ?? '—'}</td>
                  <td>{book.pageCount ?? '—'}</td>
                  <td>{book.shelf || '—'}</td>
                  <td>{totalCopies}</td>
                  <td className="table-actions-cell">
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section
      className={viewMode === 'list' ? 'books-list' : 'books-grid'}
      aria-label={tr.home.heading}
    >
      {books.map((book) => (
        <BookCard
          key={book.id}
          book={book}
          entryCount={entryCountsByBook.get(book.id) ?? 0}
          layout={viewMode === 'list' ? 'list' : 'grid'}
          onOpenDetail={onOpenDetail}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </section>
  );
}
